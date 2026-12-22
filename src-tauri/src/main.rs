#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde_json::Value;

const KEYRING_SERVICE: &str = "ai.skydive.desktop";
const OPENROUTER_ACCOUNT: &str = "openrouter";

fn openrouter_entry() -> Result<keyring::Entry, String> {
    keyring::Entry::new(KEYRING_SERVICE, OPENROUTER_ACCOUNT)
        .map_err(|error| format!("Could not access the system credential store: {error}"))
}

#[tauri::command]
fn save_openrouter_key(api_key: String) -> Result<(), String> {
    let trimmed = api_key.trim();
    if trimmed.is_empty() {
        return Err("Enter an API key first.".into());
    }
    if trimmed.len() > 512 || trimmed.chars().any(char::is_control) {
        return Err("The API key format is not valid.".into());
    }

    openrouter_entry()?
        .set_password(trimmed)
        .map_err(|error| format!("Could not save the key securely: {error}"))
}

#[tauri::command]
fn has_openrouter_key() -> bool {
    openrouter_entry()
        .and_then(|entry| entry.get_password().map_err(|error| error.to_string()))
        .is_ok()
}

#[tauri::command]
fn delete_openrouter_key() -> Result<(), String> {
    match openrouter_entry()?.delete_credential() {
        Ok(()) => Ok(()),
        Err(keyring::Error::NoEntry) => Ok(()),
        Err(error) => Err(format!("Could not remove the saved key: {error}")),
    }
}

#[tauri::command]
async fn ask_openrouter(message: String) -> Result<String, String> {
    let prompt = message.trim();
    if prompt.is_empty() {
        return Err("Type a message first.".into());
    }
    if prompt.chars().count() > 8000 {
        return Err("That message is too long. Please keep it under 8,000 characters.".into());
    }

    let api_key = openrouter_entry()?
        .get_password()
        .map_err(|_| "No OpenRouter key is saved. Open Settings and save your key first.".to_string())?;

    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(60))
        .build()
        .map_err(|_| "Could not initialize the network client.".to_string())?;

    let response = client
        .post("https://openrouter.ai/api/v1/chat/completions")
        .bearer_auth(api_key)
        .header("HTTP-Referer", "https://github.com/heeran122-arch/skydive-ai")
        .header("X-Title", "Skydive AI")
        .json(&serde_json::json!({
            "model": "openrouter/free",
            "messages": [
                { "role": "user", "content": prompt }
            ]
        }))
        .send()
        .await
        .map_err(|_| "Could not reach OpenRouter. Check your internet connection and try again.".to_string())?;

    let status = response.status();
    let body: Value = response.json().await
        .map_err(|_| "OpenRouter returned an unreadable response.".to_string())?;

    if !status.is_success() {
        let message = body
            .pointer("/error/message")
            .and_then(Value::as_str)
            .unwrap_or("OpenRouter rejected the request.");
        return Err(format!("OpenRouter error ({}): {}", status.as_u16(), message));
    }

    body.pointer("/choices/0/message/content")
        .and_then(Value::as_str)
        .map(str::to_string)
        .filter(|answer| !answer.trim().is_empty())
        .ok_or_else(|| "The model returned no text. Try again or choose another model.".to_string())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            save_openrouter_key,
            has_openrouter_key,
            delete_openrouter_key,
            ask_openrouter
        ])
        .run(tauri::generate_context!())
        .expect("error while running Skydive AI");
}
