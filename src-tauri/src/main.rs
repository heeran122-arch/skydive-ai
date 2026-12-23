#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use base64::Engine;
use serde_json::{json, Value};
use std::time::Duration;

const LOCAL_VISION_MODEL: &str = "qwen2.5vl:3b";
const MAX_IMAGE_BYTES: usize = 8 * 1024 * 1024;

#[tauri::command]
async fn analyze_screen(image_base64: String, prompt: Option<String>) -> Result<String, String> {
    let image = image_base64
        .strip_prefix("data:image/png;base64,")
        .or_else(|| image_base64.strip_prefix("data:image/jpeg;base64,"))
        .unwrap_or(&image_base64);

    if image.len() > MAX_IMAGE_BYTES * 2 {
        return Err("Screenshot is too large. Capture a smaller screen area and try again.".into());
    }

    let decoded = base64::engine::general_purpose::STANDARD
        .decode(image)
        .map_err(|_| "Screenshot data was not valid base64.".to_string())?;

    if decoded.is_empty() || decoded.len() > MAX_IMAGE_BYTES {
        return Err("Screenshot must be between 1 byte and 8 MB.".into());
    }

    let user_prompt = prompt
        .filter(|value| !value.trim().is_empty())
        .unwrap_or_else(|| {
            "Describe what is visibly displayed. Identify the application, visible UI regions, code or error messages, and any likely coding issue. Separate observations from guesses. If code is visible, quote only the relevant short lines and explain a concrete next debugging step. Do not claim to have changed files or run commands.".to_string()
        });

    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(180))
        .build()
        .map_err(|error| format!("Could not create local vision client: {error}"))?;

    let response = client
        .post("http://127.0.0.1:11434/api/chat")
        .json(&json!({
            "model": LOCAL_VISION_MODEL,
            "stream": false,
            "messages": [{
                "role": "user",
                "content": user_prompt,
                "images": [base64::engine::general_purpose::STANDARD.encode(decoded)]
            }],
            "options": { "temperature": 0.2 }
        }))
        .send()
        .await
        .map_err(|error| {
            if error.is_connect() {
                "Local vision model is not reachable. Install and start Ollama, then download qwen2.5vl:3b. No cloud AI service is used.".to_string()
            } else {
                format!("Local vision request failed: {error}")
            }
        })?;

    let status = response.status();
    let body: Value = response
        .json()
        .await
        .map_err(|error| format!("Local vision service returned invalid JSON: {error}"))?;

    if !status.is_success() {
        let detail = body.get("error").and_then(Value::as_str).unwrap_or("unknown local model error");
        return Err(format!("Local vision model error ({status}): {detail}"));
    }

    body.pointer("/message/content")
        .and_then(Value::as_str)
        .filter(|content| !content.trim().is_empty())
        .map(str::to_string)
        .ok_or_else(|| "The local vision model returned no analysis.".to_string())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![analyze_screen])
        .run(tauri::generate_context!())
        .expect("error while running Skydive AI");
}
