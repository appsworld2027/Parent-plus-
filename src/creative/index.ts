// Module 22 Creative & Asset Engine: public interface (React-free). UI lives in ./ui.ts.
// Consumers: Sharing (23, src/sharing), studios (src/space). Reads only the published page snapshot (section 5.2).
export { ASSET_KINDS, IMAGE_TEMPLATES, isStale, renderAsset, TEMPLATES, templateFor } from './assets';
export { withoutNamed } from './guard';
export { A4, brochurePdf, textWidthPt, welcomeKitPdf, winAnsi } from './pdf';
// qrMatrix / qrSvg / qrPng are raw encoders (Sharing 23 contract); anything shown to parents must go through safePageUrl or pageQr.
export { pageQr, qrColours, qrMatrix, qrSvg, QUIET_MODULES, safePageUrl } from './qr';
export type { PageQr } from './qr';
export { encodePng, matrixToRgba, qrPng } from './png';
export type { AssetKind, BrochureEdits, DocKind, PdfResult, TemplateKind, AssetSnapshot, AssetTemplate, PlacedText, PublishStatus, QrColours, QrStyle, RenderContext, RenderedAsset, RenderFailure, RenderResult } from './types';
export { canSavePhoto, MAX_PHOTO_BYTES, photoPath, preparePhoto, uploadBytes } from './photo';
export type { CoachPhoto, PhotoMime, PhotoResult, PreparedPhoto } from './photo';
