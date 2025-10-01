// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
use active_win_pos_rs::get_active_window;
use serde::Serialize;
use std::path::PathBuf;
use tauri::{AppHandle, Emitter};

#[derive(Serialize)]
struct WindowPosition {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

#[derive(Serialize)]
struct WindowInfo {
    pub title: String,
    pub process_path: PathBuf,
    pub app_name: String,
    pub window_id: String,
    pub process_id: u64,
    pub position: WindowPosition,
}

// 获取当前可见窗口
#[tauri::command]
fn get_current_window() -> Result<WindowInfo, String> {
    match get_active_window() {
        Ok(window) => Ok(WindowInfo {
            title: window.title,
            process_path: window.process_path,
            app_name: window.app_name,
            window_id: window.window_id.to_string(),
            process_id: window.process_id,
            position: WindowPosition {
                x: window.position.x,
                y: window.position.y,
                width: window.position.width,
                height: window.position.height,
            },
        }),
        Err(e) => Err("Failed to get active window".to_string()),
    }
}

fn start_rdev_listen(handle: &AppHandle) {
    let handle_clone = handle.clone(); // 克隆 handle 用于线程内部
    std::thread::spawn(move || {
        let callback_handle = handle_clone.clone(); // 再次克隆以供回调使用

        let rdev_callback = move |event: rdev::Event| {
            let _ = callback_handle.emit("rdev-event", event);
        };

        // This will block, but now it's in a separate thread
        if let Err(error) = rdev::listen(rdev_callback) {
            println!("Error: {:?}", error)
        }
    });
}

#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .setup(move |app| {
            let handle = app.handle();
            start_rdev_listen(handle);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![greet, get_current_window])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
