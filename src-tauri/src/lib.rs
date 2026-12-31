//! 心跳生成中 · AI 娘校园日常文字冒险（Galgame）
//!
//! 单窗口单 WebView，无边框 1280×720，所有游戏逻辑在 React 侧。
//! Rust 只做三件事：建窗口、单实例、把整个存档 JSON 读写到 app_data_dir/data.json。
//! 非游戏状态（CG 解锁 / 听过的 BGM / 结局 / 设置 / 存档槽）全部在这一份 JSON 里。

use std::fs;
use tauri::{Manager, WebviewUrl, WebviewWindowBuilder};

fn data_path(app: &tauri::AppHandle) -> Result<std::path::PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("data.json"))
}

fn show_main(app: &tauri::AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.show();
        let _ = w.unminimize();
        let _ = w.set_focus();
    }
}

/// 读取全部持久化数据；没有文件时返回空字符串。
#[tauri::command]
fn load_data(app: tauri::AppHandle) -> Result<String, String> {
    let p = data_path(&app)?;
    match fs::read_to_string(&p) {
        Ok(s) => Ok(s),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(String::new()),
        Err(e) => Err(e.to_string()),
    }
}

/// 整体覆盖写入（先写临时文件再 rename，避免写一半损坏存档）。
#[tauri::command]
fn save_data(app: tauri::AppHandle, data: String) -> Result<(), String> {
    let p = data_path(&app)?;
    let tmp = p.with_extension("json.tmp");
    fs::write(&tmp, data).map_err(|e| e.to_string())?;
    fs::rename(&tmp, &p).map_err(|e| e.to_string())?;
    Ok(())
}

/// 调试用：打开数据目录。
#[tauri::command]
fn open_data_dir(app: tauri::AppHandle) -> Result<(), String> {
    let p = data_path(&app)?;
    let _ = std::process::Command::new("explorer").arg(&p).spawn();
    Ok(())
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _argv, _cwd| {
            show_main(app);
        }))
        .invoke_handler(tauri::generate_handler![load_data, save_data, open_data_dir])
        .setup(|app| {
            WebviewWindowBuilder::new(
                app,
                "main",
                WebviewUrl::App("index.html".into()),
            )
            .title("心跳生成中")
            .inner_size(1280.0, 720.0)
            .min_inner_size(960.0, 540.0)
            .resizable(true)
            .decorations(false)
            .center()
            .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running aozora-letter");
}
