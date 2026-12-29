use aether_core::{Clip, ClipKind, Project, Transition};
use anyhow::{bail, Context, Result};
use std::fs;
use std::path::Path;
use std::process::Command;

/// Builds a clean single-line FFmpeg `drawtext`-safe escaped string.
fn escape_drawtext(input: &str) -> String {
    input
        .replace('\\', "\\\\")
        .replace(':', "\\:")
        .replace('\'', "\\'")
        .replace('%', "\\%")
}

/// Generates an SRT caption file matching clip timestamps.
pub fn build_srt(project: &Project) -> String {
    fn fmt_ts(sec: f64) -> String {
        let total_ms = (sec.max(0.0) * 1000.0).round() as u64;
        let ms = total_ms % 1000;
        let total_s = total_ms / 1000;
        let s = total_s % 60;
        let m = (total_s / 60) % 60;
        let h = total_s / 3600;
        format!("{:02}:{:02}:{:02},{:03}", h, m, s, ms)
    }

    let mut out = String::new();
    for (idx, clip) in project.clips.iter().enumerate() {
        out.push_str(&format!(
            "{}\n{} --> {}\n{}\n\n",
            idx + 1,
            fmt_ts(clip.start),
            fmt_ts(clip.end),
            clip.text.trim()
        ));
    }
    out
}

/// Renders one clip segment into a normalized H.264 MP4 file.
fn render_clip_segment(
    clip: &Clip,
    width: u32,
    height: u32,
    fps: u32,
    output_path: &Path,
) -> Result<()> {
    let dur = clip.duration();
    let base_bg = match clip.kind {
        ClipKind::Map => "0x101c38",
        ClipKind::TitleCard => "0x0b0f18",
        ClipKind::Photo | ClipKind::Video => "0x141926",
    };

    let mut vf_parts = vec![
        format!(
            "eq=brightness={:.2}:contrast={:.2}:saturation={:.2}",
            (clip.grade.brightness - 1.0).clamp(-0.5, 0.5),
            clip.grade.contrast.clamp(0.5, 1.8),
            clip.grade.saturation.clamp(0.0, 2.0)
        ),
        format!("scale={}:{}:force_original_aspect_ratio=increase,crop={}:{}", width, height, width, height),
    ];

    if matches!(clip.transition, Transition::Fade) && dur >= 1.2 {
        let fade_out = (dur - 0.35).max(0.0);
        vf_parts.push("fade=t=in:st=0:d=0.35".to_string());
        vf_parts.push(format!("fade=t=out:st={:.2}:d=0.35", fade_out));
    }

    // Add clean overlay text via drawtext (works even without external images)
    let title_esc = escape_drawtext(&clip.subtitle);
    let body_esc = escape_drawtext(&clip.text);
    vf_parts.push(format!(
        "drawtext=text='{}':fontcolor=0x7da8ff:fontsize=28:x=(w-text_w)/2:y=h*0.36",
        title_esc
    ));
    vf_parts.push(format!(
        "drawtext=text='{}':fontcolor=white:fontsize=42:x=(w-text_w)/2:y=h*0.48",
        body_esc
    ));

    let vf = vf_parts.join(",");
    let has_local_media = clip
        .media_path
        .as_deref()
        .map(|p| Path::new(p).exists())
        .unwrap_or(false);

    let mut cmd = Command::new("ffmpeg");
    cmd.args(["-y", "-loglevel", "error"]);

    if has_local_media {
        let media = clip.media_path.as_deref().unwrap();
        if matches!(clip.kind, ClipKind::Photo) {
            cmd.args(["-loop", "1", "-t", &format!("{:.2}", dur), "-i", media]);
        } else {
            cmd.args(["-t", &format!("{:.2}", dur), "-i", media]);
        }
    } else {
        cmd.args([
            "-f",
            "lavfi",
            "-i",
            &format!("color=c={}:s={}x{}:r={}:d={:.2}", base_bg, width, height, fps, dur),
        ]);
    }

    let status = cmd
        .args([
            "-vf",
            &vf,
            "-r",
            &fps.to_string(),
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-preset",
            "ultrafast",
            "-movflags",
            "+faststart",
        ])
        .arg(output_path)
        .status()
        .context("failed to run ffmpeg for segment")?;

    if !status.success() {
        bail!("ffmpeg failed while rendering clip {}", clip.id);
    }
    Ok(())
}

/// Renders an entire Project into a single playable MP4 using FFmpeg.
pub fn render_project_mp4(project: &Project, output_path: &Path) -> Result<()> {
    if project.clips.is_empty() {
        bail!("project contains no clips");
    }

    let temp_dir = std::env::temp_dir().join("aether_render_segments");
    fs::create_dir_all(&temp_dir).context("failed to create temp render dir")?;

    let mut list_content = String::new();
    for (idx, clip) in project.clips.iter().enumerate() {
        let seg_path = temp_dir.join(format!("seg_{:03}.mp4", idx));
        render_clip_segment(clip, project.width, project.height, project.fps, &seg_path)?;
        list_content.push_str(&format!("file '{}'\n", seg_path.display()));
    }

    let concat_list = temp_dir.join("concat.txt");
    fs::write(&concat_list, list_content).context("failed to write concat list")?;

    let mut cmd = Command::new("ffmpeg");
    cmd.args([
        "-y",
        "-loglevel",
        "error",
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        concat_list.to_str().unwrap(),
    ]);

    if let Some(vo) = project.voiceover_path.as_deref() {
        if Path::new(vo).exists() {
            cmd.args(["-i", vo, "-shortest", "-c:a", "aac", "-b:a", "192k"]);
        }
    }

    let status = cmd
        .args(["-c:v", "copy", "-movflags", "+faststart"])
        .arg(output_path)
        .status()
        .context("failed to concatenate segments with ffmpeg")?;

    let _ = fs::remove_dir_all(&temp_dir);

    if !status.success() {
        bail!("ffmpeg concat failed");
    }
    Ok(())
}
