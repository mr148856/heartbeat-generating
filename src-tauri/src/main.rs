// Windows 发布版入口：不弹控制台。
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    aozora_letter_lib::run()
}
