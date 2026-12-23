/** يصغّر الصورة قبل الرفع (WebP، أكبر ضلع 1000 بكسل) حتى يفتح التطبيق بسرعة على نت الجوال. */
export async function compressImage(file: File, maxSide = 1000): Promise<File> {
  if (file.type === 'image/svg+xml' || file.type === 'image/gif') return file
  let bmp: ImageBitmap
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }) } catch { throw new Error('المتصفح لم يستطع قراءة الصورة. جرّبي JPG أو PNG') }
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale)
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  bmp.close()
  const blob = await new Promise<Blob | null>(res => canvas.toBlob(res, 'image/webp', 0.82))
  if (!blob || (scale === 1 && blob.size >= file.size)) return file
  // سفاري القديم لا يكتب WebP فيعيد PNG
  const ext = blob.type === 'image/webp' ? 'webp' : 'png'
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.' + ext, { type: blob.type })
}
