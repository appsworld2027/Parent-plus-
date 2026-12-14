// Module 22 Creative & Asset Engine: public interface (React-free). UI lives in ./ui.ts.
// Consumers: Sharing (23, src/sharing), studios (src/space). Reads only the published page snapshot (section 5.2).
export { ASSET_KINDS, IMAGE_TEMPLATES, isStale, renderAsset, TEMPLATES, templateFor } from './assets';
export { A4, brochurePdf, welcomeKitPdf, winAnsi } from './pdf';
export { pageQr, qrColours, qrMatrix, qrSvg, QUIET_MODULES } from './qr';
export type { PageQr } from './qr';
export { encodePng, matrixToRgba, qrPng } from './png';
export type { AssetKind, BrochureEdits, DocKind, PdfResult, TemplateKind, AssetSnapshot, AssetTemplate, PlacedText, PublishStatus, QrColours, QrStyle, RenderContext, RenderedAsset, RenderFailure, RenderResult } from './types';
