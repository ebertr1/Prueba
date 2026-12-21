export const audioExtensions: Record<string, string> = {
  "audio/mpeg": "mp3", "audio/mp3": "mp3", "audio/mp4": "m4a", "audio/x-m4a": "m4a",
  "audio/aac": "aac", "audio/ogg": "ogg", "audio/wav": "wav", "audio/x-wav": "wav", "audio/webm": "webm",
};

export const audioMimeType = (type: string) => type.split(";")[0].trim().toLowerCase();

export function recordedAudio(chunks: Blob[], mimeType: string, name: string): File {
  const type = audioMimeType(mimeType || chunks.find(chunk => chunk.type)?.type || "");
  const extension = audioExtensions[type];
  if (!extension) throw new Error("El navegador grabó en un formato no compatible. Prueba con otro navegador o sube un audio.");
  const file = new File(chunks, `${name}.${extension}`, { type });
  if (!file.size) throw new Error("No se recibió audio. Vuelve a intentar la grabación.");
  if (file.size > 30 * 1024 * 1024) throw new Error("La grabación supera los 30 MB. Graba un mensaje más corto.");
  return file;
}
