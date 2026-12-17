// Regras do Studio (logic.ts). Roda com:
//   node --test src/features/studio/logic.test.mjs
import assert from "node:assert/strict"
import { test } from "node:test"

import { load } from "../finance/test-setup.mjs"

const s = await load("@/features/studio/logic")
const draft = (patch = {}) => ({ ...s.EMPTY_DRAFT, prompt: "Um café", ...patch })
const url = (src) => `https://x/${src}`

test("Seedance 2.5 sem referência vai para o texto-para-vídeo", () => {
  const d = draft()
  assert.equal(s.draftError(d), null)
  assert.equal(s.draftEndpoint(d), "/bytedance/seedance-2.5/text-to-video")
  assert.deepEqual(s.draftBody(d, url), { prompt: "Um café", duration: 5, resolution: "1080p", aspect_ratio: "9:16", generate_audio: true })
})

test("referências vão por tipo, na ordem, e as menções viram [Image N]", () => {
  const refs = [
    { kind: "image", src: "geral/a.png" },
    { kind: "video", src: "geral/b.mp4" },
    { kind: "image", src: "geral/c.png" },
  ]
  assert.equal(s.refToken(refs, 2), "@img2")
  assert.equal(s.refToken(refs, 1), "@vid1")
  const d = draft({ refs, prompt: "@img1 entra no @vid1 com @img2" })
  assert.equal(s.draftEndpoint(d), "/bytedance/seedance-2.5/reference-to-video")
  const body = s.draftBody(d, url)
  assert.equal(body.prompt, "[Image 1] entra no [Video 1] com [Image 2]")
  assert.deepEqual(body.image_urls, ["https://x/geral/a.png", "https://x/geral/c.png"])
  assert.deepEqual(body.video_urls, ["https://x/geral/b.mp4"])
  assert.equal(body.audio_urls, undefined)
})

test("limites e campos de cada modelo", () => {
  assert.match(s.draftError(draft({ model: "wan-2.7", duration: 5 })), /pelo menos uma referência/)
  assert.match(s.draftError(draft({ model: "kling-3.0", refs: [{ kind: "video", src: "geral/v.mp4" }] })), /não aceita vídeo/)
  assert.match(s.draftError(draft({ duration: 7 })), /duração/)
  assert.match(s.draftError(draft({ batch: 5 })), /1 a 4/)

  const kling = draft({ model: "kling-3.0", refs: [{ kind: "image", src: "geral/a.png" }, { kind: "image", src: "geral/b.png" }] })
  assert.equal(s.usesAspect(kling), false)
  assert.equal(s.draftEndpoint(kling), "/kling-video/v3.0/pro/image-to-video")
  assert.deepEqual(s.draftBody(kling, url), {
    prompt: "Um café",
    image_url: "https://x/geral/a.png",
    last_image_url: "https://x/geral/b.png",
    duration: 5,
    sound: "on",
  })

  const fitted = s.fitDraft(draft({ model: "wan-2.7", duration: 30, aspect: "1:1", resolution: "480p" }))
  assert.deepEqual([fitted.duration, fitted.aspect, fitted.resolution], [10, "16:9", "1080p"])
})

test("editar e estender usam o vídeo de origem", () => {
  assert.match(s.draftError(draft({ mode: "edit" })), /vídeo que vai ser editado/)
  const edit = draft({ mode: "edit", source: "https://cdn/out.mp4", prompt: "Troca o fundo" })
  assert.equal(s.draftError(edit), null)
  assert.deepEqual(s.draftBody(edit, (src) => src), { prompt: "Troca o fundo", video_url: "https://cdn/out.mp4", resolution: "1080p", generate_audio: true })
  const extend = s.draftBody({ ...edit, mode: "extend" }, (src) => src)
  assert.equal(extend.duration, 5)
  assert.equal(s.draftEndpoint({ ...edit, mode: "extend" }), "/bytedance/seedance-2.5/video-extend")
})

test("efeito: pessoa primeiro, depois lugar e produtos, no texto pronto", () => {
  const refs = [
    { kind: "image", src: "c/prod.png", role: "product" },
    { kind: "image", src: "c/eu.png", role: "character" },
  ]
  assert.match(s.draftError(draft({ mode: "effect", preset: "floating-fall", refs: refs.slice(0, 1) })), /Personagem/)
  const d = draft({ mode: "effect", preset: "floating-fall", refs, prompt: "" })
  assert.equal(s.draftError(d), null)
  const body = s.draftBody(d, url)
  assert.deepEqual(body.image_urls, ["https://x/c/eu.png", "https://x/c/prod.png"])
  assert.match(body.prompt, /^\[Image 1\] falls/)
  assert.match(body.prompt, /holding \[Image 2\]/)
})

test("parseDraft recusa caminho estranho", () => {
  assert.equal(s.parseDraft({ ...draft(), refs: [{ kind: "image", src: "../x" }] }), null)
  assert.equal(s.parseDraft({ ...draft(), refs: [{ kind: "image", src: "http://x/a.png" }] }), null)
  assert.ok(s.parseDraft({ ...draft(), refs: [{ kind: "image", src: "geral/1-a.png" }] }))
  assert.equal(s.driveFileName({ date: "2026-12-17", client: "Alfa", title: "Um: café/forte", id: "abcdef123" }), "2026-12-17 Alfa - Um café forte - abcdef.mp4")
})
