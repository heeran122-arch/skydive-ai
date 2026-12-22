#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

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

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            save_openrouter_key,
            has_openrouter_key,
            delete_openrouter_key
        ])
        .run(tauri::generate_context!())
        .expect("error while running Skydive AI");
}
