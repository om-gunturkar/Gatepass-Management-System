const SIZE = 256

export const resizePhoto = async (file) => {
  const image = await createImageBitmap(file).catch(() => {
    throw new Error("That file couldn't be opened as a photo")
  })
  const side = Math.min(image.width, image.height)
  const canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE })
  const context = canvas.getContext('2d')
  context.fillStyle = '#fff'
  context.fillRect(0, 0, SIZE, SIZE)
  context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, SIZE, SIZE)
  image.close()
  return canvas.toDataURL('image/jpeg', 0.82)
}
