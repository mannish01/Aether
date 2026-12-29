use aether_app::AppState;
use eframe::egui::{self, Color32, CornerRadius, Margin, RichText, Stroke};
use std::fs;
use std::path::Path;

const PANEL_BG: Color32 = Color32::from_rgb(26, 26, 29);
const CONTROL_BG: Color32 = Color32::from_rgb(36, 36, 40);
const HAIRLINE: Color32 = Color32::from_rgb(46, 46, 52);
const TEXT_PRI: Color32 = Color32::from_rgb(226, 226, 230);
const TEXT_SEC: Color32 = Color32::from_rgb(142, 142, 150);
const ACCENT: Color32 = Color32::from_rgb(235, 92, 52);
const SEL_COL: Color32 = Color32::from_rgb(218, 130, 56);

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

    ui.label(
        RichText::new("DELIVER  ·  RENDER SETTINGS")
            .monospace()
            .size(11.5)
            .strong()
            .color(TEXT_PRI),
    );
    ui.label(
        RichText::new("Local FFmpeg H.264 MP4 pipeline — zero cloud queue, zero watermark.")
            .color(TEXT_SEC)
            .size(11.0),
    );
    ui.add_space(6.0);
    ui.separator();
    ui.add_space(10.0);

    egui::Frame::new()
        .fill(PANEL_BG)
        .stroke(Stroke::new(1.0_f32, HAIRLINE))
        .corner_radius(CornerRadius::same(2))
        .inner_margin(Margin::same(16))
        .show(ui, |ui| {
            egui::Grid::new("deliver_settings_grid")
                .num_columns(2)
                .spacing([18.0, 10.0])
                .show(ui, |ui| {
                    ui.label(RichText::new("OUTPUT").monospace().size(10.5).color(TEXT_SEC));
                    ui.add(egui::TextEdit::singleline(&mut deliver.output_path).desired_width(380.0));
                    ui.end_row();

                    ui.label(RichText::new("RESOLUTION").monospace().size(10.5).color(TEXT_SEC));
                    ui.horizontal_wrapped(|ui| {
                        for (idx, label) in [
                            (0, "1080p  1920x1080"),
                            (1, "720p  1280x720"),
                            (2, "Vertical  1080x1920"),
                            (3, "4K  3840x2160"),
                        ] {
                            ui.selectable_value(&mut deliver.res_preset, idx, RichText::new(label).monospace().size(10.5));
                        }
                    });
                    ui.end_row();

                    ui.label(RichText::new("FRAME RATE").monospace().size(10.5).color(TEXT_SEC));
                    ui.horizontal(|ui| {
                        for f in [24, 30, 60] {
                            ui.selectable_value(&mut deliver.fps, f, RichText::new(format!("{} fps", f)).monospace().size(10.5));
                        }
                    });
                    ui.end_row();

                    ui.label(RichText::new("SEQUENCE").monospace().size(10.5).color(TEXT_SEC));
                    ui.label(
                        RichText::new(format!(
                            "{}  |  {} clips  |  {:.2}s",
                            project.title,
                            project.clips.len(),
                            project.total_duration()
                        ))
                        .monospace()
                        .size(10.5)
                        .color(SEL_COL),
                    );
                    ui.end_row();
                });

            ui.add_space(14.0);
            ui.separator();
            ui.add_space(12.0);

            ui.horizontal(|ui| {
                ui.spacing_mut().item_spacing.x = 8.0;
                if ui
                    .add(
                        egui::Button::new(RichText::new("START RENDER").monospace().size(11.0).strong().color(Color32::WHITE))
                            .fill(ACCENT)
                            .stroke(Stroke::NONE)
                            .corner_radius(CornerRadius::same(2)),
                    )
                    .clicked()
                {
                    let path = Path::new(&deliver.output_path);
                    match state.render_mp4(path) {
                        Ok(_) => {
                            let msg = format!("DONE  {}  ({} fps)", deliver.output_path, deliver.fps);
                            deliver.history.push(msg.clone());
                            *status = msg;
                        }
                        Err(e) => {
                            let msg = format!("FAIL  {}", e);
                            deliver.history.push(msg.clone());
                            *status = msg;
                        }
                    }
                }

                if ui
                    .add(
                        egui::Button::new(RichText::new("EXPORT .SRT").monospace().size(10.5).color(TEXT_PRI))
                            .fill(CONTROL_BG)
                            .stroke(Stroke::new(1.0_f32, HAIRLINE))
                            .corner_radius(CornerRadius::same(2)),
                    )
                    .clicked()
                {
                    let _ = fs::write("/tmp/aether_captions.srt", state.export_srt());
                    *status = "Exported /tmp/aether_captions.srt".to_string();
                }

                if ui
                    .add(
                        egui::Button::new(RichText::new("EXPORT CREDITS.TXT").monospace().size(10.5).color(TEXT_PRI))
                            .fill(CONTROL_BG)
                            .stroke(Stroke::new(1.0_f32, HAIRLINE))
                            .corner_radius(CornerRadius::same(2)),
                    )
                    .clicked()
                {
                    let _ = fs::write("/tmp/aether_credits.txt", state.export_credits());
                    *status = "Exported /tmp/aether_credits.txt".to_string();
                }
            });
        });

    if !deliver.history.is_empty() {
        ui.add_space(12.0);
        egui::Frame::new()
            .fill(PANEL_BG)
            .stroke(Stroke::new(1.0_f32, HAIRLINE))
            .corner_radius(CornerRadius::same(2))
            .inner_margin(Margin::same(12))
            .show(ui, |ui| {
                ui.label(RichText::new("RENDER QUEUE").monospace().size(10.0).color(TEXT_SEC));
                ui.add_space(6.0);
                for item in deliver.history.iter().rev() {
                    ui.label(RichText::new(item).monospace().size(10.5).color(TEXT_PRI));
                }
            });
    }
}
