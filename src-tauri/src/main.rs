#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use base64::Engine;
use serde_json::{json, Value};
use std::time::Duration;

const LOCAL_VISION_MODEL: &str = "qwen2.5vl:3b";
const LOCAL_CHAT_MODEL: &str = "qwen2.5:3b";
const MAX_IMAGE_BYTES: usize = 8 * 1024 * 1024;
const MAX_CHAT_MESSAGES: usize = 30;
const MAX_CHAT_CHARS: usize = 24_000;

async fn ollama_client(timeout: Duration) -> Result<reqwest::Client, String> {
    reqwest::Client::builder().timeout(timeout).build()
        .map_err(|error| format!("Could not create local Ollama client: {error}"))
}

async fn installed_models(client: &reqwest::Client) -> Result<Vec<String>, String> {
    let response = client.get("http://127.0.0.1:11434/api/tags").send().await
        .map_err(|_| "Ollama is not running or is not reachable at 127.0.0.1:11434. Install and start Ollama, then retry.".to_string())?;
    if !response.status().is_success() {
        return Err(format!("Ollama returned status {} while checking installed models.", response.status()));
    }
    let body: Value = response.json().await
        .map_err(|error| format!("Ollama returned invalid model-list data: {error}"))?;
    Ok(body.get("models").and_then(Value::as_array).cloned().unwrap_or_default()
        .iter().filter_map(|model| model.get("name").and_then(Value::as_str).map(str::to_string)).collect())
}

fn has_model(models: &[String], required: &str) -> bool {
    models.iter().any(|name| name == required || name.starts_with(&format!("{required}:")))
}

#[tauri::command]
async fn check_chat_status() -> Result<Value, String> {
    let client = ollama_client(Duration::from_secs(8)).await?;
    let models = installed_models(&client).await?;
    let ready = has_model(&models, LOCAL_CHAT_MODEL);
    Ok(json!({
        "ollamaRunning": true,
        "modelReady": ready,
        "model": LOCAL_CHAT_MODEL,
        "installedModels": models,
        "message": if ready { "Local chat model is ready. Messages are processed by Ollama on this computer.".to_string() } else { format!("Ollama is running, but the chat model is missing. Run: ollama pull {LOCAL_CHAT_MODEL}") }
    }))
}

#[tauri::command]
async fn chat_local(messages: Vec<Value>) -> Result<String, String> {
    if messages.is_empty() || messages.len() > MAX_CHAT_MESSAGES {
        return Err(format!("A conversation must contain between 1 and {MAX_CHAT_MESSAGES} messages."));
    }
    let mut safe_messages = Vec::with_capacity(messages.len() + 1);
    safe_messages.push(json!({
        "role": "system",
        "content": "You are Vexa, a helpful desktop AI assistant. Be clear, accurate, and practical. You may explain code and suggest changes, but you cannot claim to access the user's files, control their computer, send messages, or complete actions unless a connected tool actually confirms it. Ask before consequential actions. Distinguish facts from guesses."
    }));
    let mut total_chars = 0usize;
    for message in messages {
        let role = message.get("role").and_then(Value::as_str).unwrap_or("");
        let content = message.get("content").and_then(Value::as_str).unwrap_or("");
        if role != "user" && role != "assistant" {
            return Err("Only user and assistant chat messages are accepted.".into());
        }
        if content.trim().is_empty() || content.chars().count() > 6_000 {
            return Err("Each chat message must contain 1 to 6,000 characters.".into());
        }
        total_chars += content.chars().count();
        if total_chars > MAX_CHAT_CHARS {
            return Err("This conversation is too long. Start a new chat and try again.".into());
        }
        safe_messages.push(json!({ "role": role, "content": content }));
    }

    let client = ollama_client(Duration::from_secs(180)).await?;
    let models = installed_models(&client).await?;
    if !has_model(&models, LOCAL_CHAT_MODEL) {
        return Err(format!("The local chat model is missing. Run: ollama pull {LOCAL_CHAT_MODEL}"));
    }
    let response = client.post("http://127.0.0.1:11434/api/chat")
        .json(&json!({
            "model": LOCAL_CHAT_MODEL,
            "stream": false,
            "messages": safe_messages,
            "options": { "temperature": 0.35 }
        }))
        .send().await.map_err(|error| format!("Could not reach the local model: {error}"))?;
    let status = response.status();
    let body: Value = response.json().await
        .map_err(|error| format!("Local model returned invalid JSON: {error}"))?;
    if !status.is_success() {
        let detail = body.get("error").and_then(Value::as_str).unwrap_or("unknown local model error");
        return Err(format!("Local model error ({status}): {detail}"));
    }
    body.pointer("/message/content").and_then(Value::as_str)
        .filter(|content| !content.trim().is_empty()).map(str::to_string)
        .ok_or_else(|| "The local model returned an empty response.".into())
}

#[tauri::command]
async fn check_vision_status() -> Result<Value, String> {
    let client = ollama_client(Duration::from_secs(8)).await?;
    let installed = installed_models(&client).await?;
    let ready = has_model(&installed, LOCAL_VISION_MODEL);
    Ok(json!({
        "ollamaRunning": true,
        "modelReady": ready,
        "requiredModel": LOCAL_VISION_MODEL,
        "installedModels": installed,
        "message": if ready { "Local vision model is installed and Ollama is reachable.".to_string() } else { format!("Ollama is running, but the required vision model is missing. Run: ollama pull {LOCAL_VISION_MODEL}") }
    }))
}

#[tauri::command]
async fn analyze_screen(image_base64: String, prompt: Option<String>) -> Result<String, String> {
    let image = image_base64.strip_prefix("data:image/png;base64,")
        .or_else(|| image_base64.strip_prefix("data:image/jpeg;base64,")).unwrap_or(&image_base64);
    if image.len() > MAX_IMAGE_BYTES * 2 {
        return Err("Screenshot is too large. Capture a smaller screen area and try again.".into());
    }
    let decoded = base64::engine::general_purpose::STANDARD.decode(image)
        .map_err(|_| "Screenshot data was not valid base64.".to_string())?;
    if decoded.is_empty() || decoded.len() > MAX_IMAGE_BYTES {
        return Err("Screenshot must be between 1 byte and 8 MB.".into());
    }
    let user_prompt = prompt.filter(|value| !value.trim().is_empty()).unwrap_or_else(|| {
        "Describe what is visibly displayed. Identify the application, visible UI regions, code or error messages, and any likely coding issue. Separate observations from guesses. Do not claim to have changed files or run commands.".to_string()
    });
    let client = ollama_client(Duration::from_secs(180)).await?;
    let response = client.post("http://127.0.0.1:11434/api/chat").json(&json!({
        "model": LOCAL_VISION_MODEL,
        "stream": false,
        "messages": [{ "role": "user", "content": user_prompt, "images": [base64::engine::general_purpose::STANDARD.encode(decoded)] }],
        "options": { "temperature": 0.2 }
    })).send().await.map_err(|error| {
        if error.is_connect() { "Local vision model is not reachable. Install and start Ollama, then download qwen2.5vl:3b. No cloud AI service is used.".to_string() }
        else { format!("Local vision request failed: {error}") }
    })?;
    let status = response.status();
    let body: Value = response.json().await.map_err(|error| format!("Local vision service returned invalid JSON: {error}"))?;
    if !status.is_success() {
        let detail = body.get("error").and_then(Value::as_str).unwrap_or("unknown local model error");
        return Err(format!("Local vision model error ({status}): {detail}"));
    }
    body.pointer("/message/content").and_then(Value::as_str)
        .filter(|content| !content.trim().is_empty()).map(str::to_string)
        .ok_or_else(|| "The local vision model returned no analysis.".to_string())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![analyze_screen, check_vision_status, check_chat_status, chat_local])
        .run(tauri::generate_context!())
        .expect("error while running Vexa AI");
}
