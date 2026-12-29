use aether_core::{EditorCommand, EditorHistory, Project};
use aether_media::build_credits_text;
use aether_render::{build_srt, render_project_mp4};
use anyhow::{bail, Context, Result};
use std::env;
use std::fs;
use std::path::Path;

fn print_usage() {
    println!("aether-cli — Rust Documentary Engine (Phase 1)");
    println!();
    println!("Commands:");
    println!("  init <project.json>               Create a demo project manifest");
    println!("  render <project.json> <out.mp4>   Render project to 1080p MP4 via FFmpeg");
    println!("  credits <project.json>            Print formatted media credits");
    println!("  srt <project.json> <out.srt>      Export SRT captions");
    println!("  pacing <project.json> <seconds>   Set all clip durations & save");
}

fn load_project(path: &str) -> Result<Project> {
    let raw = fs::read_to_string(path).with_context(|| format!("failed to read {}", path))?;
    let project: Project = serde_json::from_str(&raw).context("invalid project JSON")?;
    Ok(project)
}

fn save_project(path: &str, project: &Project) -> Result<()> {
    let json = serde_json::to_string_pretty(project)?;
    fs::write(path, json).with_context(|| format!("failed to write {}", path))?;
    Ok(())
}

fn main() -> Result<()> {
    let args: Vec<String> = env::args().collect();
    if args.len() < 2 {
        print_usage();
        return Ok(());
    }

    match args[1].as_str() {
        "init" => {
            let out = args.get(2).map(|s| s.as_str()).unwrap_or("demo.aether.json");
            let project = Project::demo();
            save_project(out, &project)?;
            println!("Created {} ({} clips, {:.1}s)", out, project.clips.len(), project.total_duration());
        }
        "render" => {
            let proj_path = args.get(2).context("usage: aether-cli render <project.json> <out.mp4>")?;
            let out_path = args.get(3).map(|s| s.as_str()).unwrap_or("out.mp4");
            let project = load_project(proj_path)?;
            println!("Rendering '{}' ({}x{} @ {}fps)...", project.title, project.width, project.height, project.fps);
            render_project_mp4(&project, Path::new(out_path))?;
            println!("Rendered {}", out_path);
        }
        "credits" => {
            let proj_path = args.get(2).context("usage: aether-cli credits <project.json>")?;
            let project = load_project(proj_path)?;
            println!("{}", build_credits_text(&project));
        }
        "srt" => {
            let proj_path = args.get(2).context("usage: aether-cli srt <project.json> <out.srt>")?;
            let out_path = args.get(3).map(|s| s.as_str()).unwrap_or("captions.srt");
            let project = load_project(proj_path)?;
            fs::write(out_path, build_srt(&project))?;
            println!("Exported {}", out_path);
        }
        "pacing" => {
            let proj_path = args.get(2).context("usage: aether-cli pacing <project.json> <seconds>")?;
            let dur: f64 = args.get(3).context("missing seconds")?.parse()?;
            let mut history = EditorHistory::new(load_project(proj_path)?);
            history.apply(EditorCommand::SetDurationAll { duration: dur })?;
            save_project(proj_path, &history.project)?;
            println!("Retimed {} to {:.1}s total", proj_path, history.project.total_duration());
        }
        other => bail!("unknown command '{}'. Run without args for help.", other),
    }

    Ok(())
}
