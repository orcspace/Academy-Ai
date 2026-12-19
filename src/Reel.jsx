import React, { useState, useRef, useEffect } from "react";
import {
  Play,
  Pause,
  Maximize,
  Minimize,
  Volume2,
  VolumeX,
  RotateCcw,
} from "lucide-react";
const clock = (seconds) => "0:" + String(Math.floor(seconds)).padStart(2, "0");
export default function Reel({ t }) {
  const video = useRef(null),
    player = useRef(null),
    [playing, setPlaying] = useState(false),
    [muted, mute] = useState(false),
    [time, setTime] = useState(0),
    [full, expand] = useState(false),
    [failed, failure] = useState(false);
  const toggle = () =>
    playing
      ? video.current.pause()
      : video.current.play().catch((err) => {
          if (err.name !== "AbortError") failure(true);
        });
  const fullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (player.current.requestFullscreen)
      player.current.requestFullscreen();
    else video.current.webkitEnterFullscreen?.();
  };
  useEffect(() => {
    const sync = () => expand(document.fullscreenElement === player.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const action = playing
    ? t("Пауза", "Pause")
    : t("Смотреть шоурил", "Play showreel");
  return (
    <section
      ref={player}
      aria-label={t("Шоурил академии", "Academy showreel")}
      className={"reel " + (playing ? "running" : "")}
    >
      <video
        ref={video}
        src="/reel.mp4"
        preload="none"
        playsInline
        poster="/moon.webp"
        muted={muted}
        onClick={toggle}
        onError={() => failure(true)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.target.currentTime)}
      />
      {!playing && (
        <button className="play" aria-label={action} onClick={toggle}>
          {time >= 24 ? (
            <RotateCcw />
          ) : (
            <Play size={31} strokeWidth={1} fill="white" />
          )}
        </button>
      )}
      <div className="stamp">
        <i />
        SHOWREEL
      </div>
      <div className="transport">
        <button aria-label={action} onClick={toggle}>
          {playing ? (
            <Pause fill="currentColor" />
          ) : (
            <Play fill="currentColor" />
          )}
        </button>
        <span>{clock(time)}</span>
        <input
          aria-label={t("Перемотка", "Seek")}
          style={{ "--fill": (time * 100) / 24 + "%" }}
          type="range"
          step=".05"
          min="0"
          max="24"
          value={time}
          onChange={(e) => {
            const v = video.current;
            if (!v.readyState) v.preload = "auto";
            v.currentTime = +e.target.value;
            setTime(+e.target.value);
          }}
        />
        <span>0:24</span>
        <button
          aria-label={
            muted ? t("Включить звук", "Unmute") : t("Без звука", "Mute")
          }
          onClick={() => mute(!muted)}
        >
          {muted ? <VolumeX /> : <Volume2 />}
        </button>
        <button
          aria-label={t("Во весь экран", "Fullscreen")}
          onClick={fullscreen}
        >
          {full ? <Minimize /> : <Maximize />}
        </button>
      </div>
      {failed && (
        <a className="fallback" href="/reel.mp4">
          {t("Открыть видео", "Open video")}
        </a>
      )}
    </section>
  );
}
