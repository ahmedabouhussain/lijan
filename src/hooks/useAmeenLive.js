import {
  useState,
  useRef,
  useLayoutEffect,
  useEffect,
  useCallback,
} from "react";
import { base44 } from "@/api/base44Client";

import { delivery } from "@/lib/ameenDelivery";
const call = async (payload) =>
  (await base44.functions.invoke("AmeenLive", payload)).data;
const endLease = (id) => {
  if (id) call({ op: "end", id }).catch(() => {});
};
const idle = {
  phase: "idle",
  input: 0,
  output: 0,
  muted: false,
  quiet: false,
  caption: "",
  userText: "",
  error: "",
  blocked: false,
};
function release(s) {
  clearTimeout(s.timeout);
  clearInterval(s.check);
  clearTimeout(s.deadline);
  clearTimeout(s.expiry);
  clearTimeout(s.disconnect);
  cancelAnimationFrame(s.frame);
  s.abort.abort();
  s.stream?.getTracks().forEach((t) => t.stop());
  if (s.audio) {
    s.audio.pause();
    s.audio.srcObject = null;
  }
  s.pc?.getReceivers().forEach((r) => r.track?.stop());
  s.channel?.close();
  s.pc?.close();
  s.ctx?.close().catch(() => {});
  endLease(s.id);
}
function gather(s) {
  return new Promise((resolve, reject) => {
    const finish = () => {
      if (s.pc.iceGatheringState === "complete") {
        s.pc.onicegatheringstatechange = null;
        resolve();
      }
    };
    s.abort.signal.addEventListener("abort", () => reject(Error("ended")), {
      once: true,
    });
    s.pc.onicegatheringstatechange = finish;
    finish();
  });
}
function meter(ctx, stream) {
  const node = ctx.createAnalyser();
  node.fftSize = 512;
  ctx.createMediaStreamSource(stream).connect(node);
  const buf = new Float32Array(512);
  return () => {
    node.getFloatTimeDomainData(buf);
    let v = 0;
    for (const x of buf) v += x * x;
    return Math.min(1, Math.sqrt(v / buf.length) * 7);
  };
}
export default function useAmeenLive(key, payload) {
  const current = useRef(null);
  const [state, set] = useState(idle);
  const stop = useCallback((error = "") => {
    const s = current.current;
    current.current = null;
    if (s) release(s);
    set({ ...idle, error });
  }, []);
  useLayoutEffect(() => {
    stop();
    return () => {
      const s = current.current;
      current.current = null;
      if (s) release(s);
    };
  }, [key, stop]);
  useEffect(() => {
    const hidden = () => {
      if (document.hidden && current.current) stop("hidden");
    };
    const leave = () => stop();
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", leave);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("pagehide", leave);
    };
  }, [stop]);
  const start = async () => {
    if (current.current) return;
    if (!window.RTCPeerConnection || !navigator.mediaDevices?.getUserMedia)
      return stop("unsupported");
    const s = { abort: new AbortController() };
    current.current = s;
    const valid = () => current.current === s;
    const patch = (values) => {
      if (valid()) set((prev) => ({ ...prev, ...values }));
    };
    const fail = (code) => {
      if (valid()) stop(code);
    };
    patch({ ...idle, phase: "connecting" });
    s.timeout = setTimeout(() => fail("timeout"), 45000);
    try {
      s.audio = new Audio();
      s.audio.autoplay = true;
      s.audio.setAttribute("playsinline", "");
      const Context = window.AudioContext || window.webkitAudioContext;
      if (Context) {
        s.ctx = new Context();
        s.ctx.resume().catch(() => {});
      }
      const mic = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      if (!valid()) {
        mic.getTracks().forEach((t) => t.stop());
        return;
      }
      s.stream = mic;
      const pc = (s.pc = new RTCPeerConnection());
      const track = mic.getAudioTracks()[0];
      track.onended = () => fail("device");
      pc.addTrack(track, mic);
      const input = s.ctx ? meter(s.ctx, mic) : () => 0;
      let output = () => 0,
        last = 0,
        reply = "",
        turn = "",
        capturing = false;
      function draw(now) {
        if (!valid()) return;
        s.frame = requestAnimationFrame(draw);
        if (now - last < 65) return;
        last = now;
        const a = track.enabled ? input() : 0,
          b = output();
        patch({ input: a, output: b, talking: b > 0.035 || capturing });
      }
      s.frame = requestAnimationFrame(draw);
      const channel = (s.channel = pc.createDataChannel("oai-events"));
      channel.onmessage = (e) => {
        if (!valid()) return;
        let m;
        try {
          m = JSON.parse(e.data);
        } catch {
          return;
        }
        const type = m?.type || "";
        if (type === "input_audio_buffer.speech_started") {
          capturing = false;
          reply = "";
          patch({ userText: "", caption: "", listening: true });
        }
        if (type === "input_audio_buffer.speech_stopped")
          patch({ listening: false });
        if (type === "conversation.item.input_audio_transcription.completed")
          patch({ userText: String(m.transcript || "").slice(-900) });
        if (/response\.(output_)?audio_transcript\.(delta|done)$/.test(type)) {
          if (turn !== m.item_id) {
            turn = m.item_id;
            reply = "";
          }
          reply = (m.transcript || reply + (m.delta || "")).slice(-1800);
          patch({ caption: reply });
        }
        if (type === "output_audio_buffer.started") capturing = true;
        if (/output_audio_buffer\.(cleared|stopped)|response.done/.test(type))
          capturing = false;
        if (type === "error" && m.error?.code !== "response_cancel_not_active")
          fail("connection");
      };
      channel.onclose = () => fail("connection");
      pc.ontrack = (e) => {
        if (!valid()) return;
        const stream = e.streams[0] || new MediaStream([e.track]);
        s.audio.srcObject = stream;
        if (s.ctx) output = meter(s.ctx, stream);
        s.audio.play().catch(() => patch({ blocked: true }));
      };
      pc.onconnectionstatechange = () => {
        if (!valid()) return;
        if (pc.connectionState === "connected") {
          clearTimeout(s.timeout);
          clearTimeout(s.disconnect);
          patch({ phase: "active" });
        }
        if (["closed", "failed"].includes(pc.connectionState))
          fail("connection");
        if (pc.connectionState === "disconnected") {
          clearTimeout(s.disconnect);
          s.disconnect = setTimeout(() => fail("connection"), 5000);
        }
      };
      await pc.setLocalDescription(await pc.createOffer());
      if (!valid()) return;
      await gather(s);
      if (!valid()) return;
      const data = await call({
        ...payload,
        op: "start",
        consent: true,
        delivery: delivery(),
        sdp: pc.localDescription.sdp,
      });
      if (!valid()) {
        endLease(data?.id);
        return;
      }
      s.id = data?.id;
      if (!s.id || !data.sdp) return fail(data?.code || "connection");
      patch({ asOf: data.asOf });
      s.expiry = setTimeout(
        () => fail("expired"),
        Math.max(
          1000,
          Math.min(1800000, Date.parse(data.expires) - Date.now() || 1800000),
        ),
      );
      let checking = false;
      s.check = setInterval(async () => {
        if (checking || !valid()) return;
        checking = true;
        s.deadline = setTimeout(() => fail("scope_changed"), 12000);
        try {
          const r = await call({ ...payload, op: "check", id: s.id });
          if (!r?.ok) fail("scope_changed");
        } catch {
          fail("scope_changed");
        } finally {
          clearTimeout(s.deadline);
          checking = false;
        }
      }, 25000);
      await pc.setRemoteDescription({ type: "answer", sdp: data.sdp });
    } catch (e) {
      fail(
        e?.response?.data?.code ||
          e?.data?.code ||
          {
            NotAllowedError: "permission",
            NotReadableError: "device",
            NotFoundError: "device",
          }[e.name] ||
          "connection",
      );
    }
  };
  const mute = () => {
    const t = current.current?.stream?.getAudioTracks()?.[0];
    if (t) {
      t.enabled = !t.enabled;
      set((v) => ({ ...v, muted: !t.enabled }));
    }
  };
  const output = async () => {
    const s = current.current;
    if (!s) return;
    const a = s.audio;
    a.muted = state.blocked ? false : !a.muted;
    try {
      if (!a.muted) await a.play();
      if (current.current === s)
        set((v) => ({ ...v, quiet: a.muted, blocked: false }));
    } catch {
      if (current.current === s) set((v) => ({ ...v, blocked: true }));
    }
  };
  return {
    ...state,
    on: state.phase !== "idle",
    start,
    stop,
    mute,
    toggleOutput: output,
  };
}
