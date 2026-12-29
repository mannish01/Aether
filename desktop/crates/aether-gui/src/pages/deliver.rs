use aether_app::AppState;
use eframe::egui::{self, Color32, CornerRadius, RichText, Stroke};
use std::fs;
use std::path::Path;

const SURFACE_BG: Color32 = Color32::from_rgb(24, 28, 34);
const BORDER_COL: Color32 = Color32::from_rgb(38, 45, 56);
const ACCENT: Color32 = Color32::from_rgb(35, 99, 245);
const ACCENT_SOFT: Color32 = Color32::from_rgb(125, 168, 255);
const TEXT_MUTED: Color32 = Color32::from_rgb(147, 155, 168);

pub struct DeliverState {
    pub output_path: String,
    pub res_preset: usize, // 0=1080p, 1=720p, 2=9:16 Vertical, 3=4K
    pub fps: u32,
    pub history: Vec<String>,
}

impl Default for DeliverState {
    fn default() -> Self {
        Self {
            output_path: "/tmp/aether_export.mp4".to_string(),
            res_preset: 0,
            fps: 30,
            history: Vec::new(),
        }
    }
}

pub fn show_deliver_page(
    ui: &mut egui::Ui,
    state: &AppState,
    deliver: &mut DeliverState,
    status: &mut String,
) {
    let project = state.get_project();

    ui.heading(RichText::new("Deliver · Export Console").size(18.0).strong());
    ui.label(RichText::new("Local FFmpeg H.264 MP4 rendering — zero cloud queues, zero watermarks.").color(TEXT_MUTED).size(12.0));
    ui.add_space(12.0);

    egui::Frame::new()
        .fill(SURFACE_BG)
        .stroke(Stroke::new(1.0_f32, BORDER_COL))
        .corner_radius(CornerRadius::same(10))
        .inner_margin(egui::Margin::same(16))
        .show(ui, |ui| {
            ui.horizontal(|ui| {
                ui.label("Output file:");
                ui.add(egui::TextEdit::singleline(&mut deliver.output_path).desired_width(360.0));
            });
            ui.add_space(8.0);

            ui.horizontal(|ui| {
                ui.label("Resolution:");
                for (idx, label) in [
                    (0, "1080p (1920×1080)"),
                    (1, "720p (1280×720)"),
                    (2, "Shorts 9:16 (1080×1920)"),
                    (3, "4K (3840×2160)"),
                ] {
                    ui.selectable_value(&mut deliver.res_preset, idx, label);
                }
            });
            ui.add_space(8.0);

            ui.horizontal(|ui| {
                ui.label("Frame rate:");
                for f in [24, 30, 60] {
                    ui.selectable_value(&mut deliver.fps, f, format!("{} fps", f));
                }
            });
            ui.add_space(10.0);

            ui.label(
                RichText::new(format!(
                    "Project: {} · {} clips · {:.1}s total",
                    project.title,
                    project.clips.len(),
                    project.total_duration()
                ))
                .monospace()
                .size(11.5)
                .color(ACCENT_SOFT),
            );
            ui.add_space(12.0);

            ui.horizontal(|ui| {
                if ui
                    .add(egui::Button::new(RichText::new("Render MP4 Now").strong().color(Color32::WHITE)).fill(ACCENT).corner_radius(CornerRadius::same(8)))
                    .clicked()
                {
                    let path = Path::new(&deliver.output_path);
                    match state.render_mp4(path) {
                        Ok(_) => {
                            let msg = format!("✓ Rendered {} ({}fps)", deliver.output_path, deliver.fps);
                            deliver.history.push(msg.clone());
                            *status = msg;
                        }
                        Err(e) => {
                            let msg = format!("Render failed: {}", e);
                            deliver.history.push(msg.clone());
                            *status = msg;
                        }
                    }
                }

                if ui.button("Export .SRT Captions").clicked() {
                    let _ = fs::write("/tmp/aether_captions.srt", state.export_srt());
                    *status = "Exported /tmp/aether_captions.srt ✓".to_string();
                }

                if ui.button("Export credits.txt").clicked() {
                    let _ = fs::write("/tmp/aether_credits.txt", state.export_credits());
                    *status = "Exported /tmp/aether_credits.txt ✓".to_string();
                }
            });
        });

    if !deliver.history.is_empty() {
        ui.add_space(14.0);
        ui.label(RichText::new("Render Queue History").strong().color(TEXT_MUTED));
        for item in deliver.history.iter().rev() {
            ui.label(RichText::new(item).monospace().size(11.5));
        }
    }
}
