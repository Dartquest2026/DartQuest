import { BOARD_MODEL_RADII, DART_ORDER, NORMALIZED_CENTER, normalizedBoardPoint } from '../campaignModes/cameraVision/boardGeometry.js'
import { projectPoint } from '../campaignModes/cameraVision/boardHomography.js'
import { detectBoard } from '../campaignModes/cameraVision/boardLocator.js'

export const ZOOM_SCENE = 'DartQuest Kamerazoom'

export async function calibrateObsZoom(obs, sourceName) {
  const { imageData } = await obs.request('GetSourceScreenshot', { sourceName, imageFormat: 'png', imageWidth: 480 })
  const image = new Image()
  image.src = imageData
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = image.width
  canvas.height = image.height
  const context = canvas.getContext('2d')
  context.drawImage(image, 0, 0)
  const board = detectBoard(context.getImageData(0, 0, image.width, image.height))
  if (!board.valid) throw Error('Board im Kamerabild nicht erkannt. Das ganze Board mit der 20 oben zeigen.')

  const { scenes } = await obs.request('GetSceneList')
  if (!scenes.some(scene => scene.sceneName === ZOOM_SCENE)) {
    await obs.request('CreateScene', { sceneName: ZOOM_SCENE })
  }
  const { sceneItems } = await obs.request('GetSceneItemList', { sceneName: ZOOM_SCENE })
  const existing = sceneItems.find(item => item.sourceName === sourceName)
  const { sceneItemId } = existing ?? await obs.request('CreateSceneItem', {
    sceneName: ZOOM_SCENE, sourceName, sceneItemEnabled: true,
  })
  for (const item of sceneItems.filter(item => item.inputKind && item.sceneItemId !== sceneItemId && item.sceneItemEnabled)) {
    await obs.request('SetSceneItemEnabled', {
      sceneName: ZOOM_SCENE, sceneItemId: item.sceneItemId, sceneItemEnabled: false,
    })
  }
  if (existing && !existing.sceneItemEnabled) {
    await obs.request('SetSceneItemEnabled', { sceneName: ZOOM_SCENE, sceneItemId, sceneItemEnabled: true })
  }
  const { sceneItemTransform } = await obs.request('GetSceneItemTransform', { sceneName: ZOOM_SCENE, sceneItemId })
  const { baseWidth, baseHeight } = await obs.request('GetVideoSettings')
  if (!sceneItemTransform.sourceWidth || !sceneItemTransform.sourceHeight || !baseWidth || !baseHeight) {
    throw Error('OBS meldet keine Bildgröße für diese Kamera.')
  }
  return {
    sourceName, sceneItemId, baseWidth, baseHeight,
    width: sceneItemTransform.sourceWidth, height: sceneItemTransform.sourceHeight,
    sampleWidth: image.width, sampleHeight: image.height, transform: board.transform.inverseHomography,
  }
}

export function obsZoomTransform(profile, field, framing = 'board') {
  const { width, height, baseWidth, baseHeight, sampleWidth, sampleHeight, transform } = profile
  const center = { x: NORMALIZED_CENTER, y: NORMALIZED_CENTER }
  const ring = field[0]
  const sector = DART_ORDER.indexOf(Number(field.slice(1)))
  const radius = { S: (BOARD_MODEL_RADII.outerBull + BOARD_MODEL_RADII.tripleInner) / 2,
    D: (BOARD_MODEL_RADII.doubleInner + BOARD_MODEL_RADII.doubleOuter) / 2,
    T: (BOARD_MODEL_RADII.tripleInner + BOARD_MODEL_RADII.tripleOuter) / 2 }
  const angle = -Math.PI / 2 + sector * Math.PI / 10
  const fieldPoint = sector < 0 ? center : normalizedBoardPoint(angle, radius[ring])
  const project = point => {
    const mapped = projectPoint(transform, point)
    if (!mapped) throw Error('Der Zoom-Ausschnitt konnte nicht berechnet werden.')
    return { x: mapped.x * width / sampleWidth, y: mapped.y * height / sampleHeight }
  }
  const aim = project(fieldPoint)
  const bull = project(center)
  const rim = project(normalizedBoardPoint(-Math.PI / 2, BOARD_MODEL_RADII.doubleOuter))
  const boardRadius = Math.hypot(rim.x - bull.x, rim.y - bull.y)
  const focused = framing === 'sector'
  const radiusToFrame = focused && sector < 0 ? BOARD_MODEL_RADII.tripleInner : BOARD_MODEL_RADII.doubleOuter
  const fieldWedge = focused && sector >= 0
  const samples = Array.from({ length: 48 }, (_, index) => {
    const theta = fieldWedge ? angle + (index / 47 - 0.5) * Math.PI / 10 : index * Math.PI / 24
    return project(normalizedBoardPoint(theta, radiusToFrame))
  })
  if (fieldWedge) samples.push(bull)
  const margin = boardRadius * 0.09
  const bounds = {
    left: Math.max(0, Math.min(...samples.map(point => point.x)) - margin),
    right: Math.min(width, Math.max(...samples.map(point => point.x)) + margin),
    top: Math.max(0, Math.min(...samples.map(point => point.y)) - margin),
    bottom: Math.min(height, Math.max(...samples.map(point => point.y)) + margin),
  }
  const aspect = baseWidth / baseHeight
  const frameWidth = Math.ceil(bounds.right) - Math.floor(bounds.left)
  const frameHeight = Math.ceil(bounds.bottom) - Math.floor(bounds.top)
  const room = focused ? 1 : 1.15
  const fittedWidth = Math.min(width, Math.max(2, Math.ceil(Math.max(frameWidth, frameHeight * aspect) * room)))
  const fittedHeight = Math.min(height, Math.max(2, Math.ceil(Math.max(frameHeight, frameWidth / aspect) * room)))
  const scale = 0.8 * Math.min(baseWidth / fittedWidth, baseHeight / fittedHeight)
  const cropWidth = Math.min(width, Math.floor(baseWidth / scale))
  const cropHeight = Math.min(height, Math.floor(baseHeight / scale))
  const x = cropStart(bounds.left, bounds.right, aim.x, cropWidth, width)
  const y = cropStart(bounds.top, bounds.bottom, aim.y, cropHeight, height)
  return {
    cropLeft: x, cropTop: y, cropRight: width - x - cropWidth, cropBottom: height - y - cropHeight,
    scaleX: scale, scaleY: scale,
    positionX: positionWithinFrame(baseWidth, cropWidth, scale, aim.x - x),
    positionY: positionWithinFrame(baseHeight, cropHeight, scale, aim.y - y),
    rotation: 0, alignment: 5, boundsType: 'OBS_BOUNDS_NONE',
  }
}

function positionWithinFrame(outputSize, cropSize, scale, aim) {
  return Math.max(0, Math.min(outputSize - cropSize * scale, outputSize / 2 - aim * scale))
}

function cropStart(start, end, aim, size, limit) {
  const minimum = Math.max(0, Math.ceil(end) - size)
  const maximum = Math.min(limit - size, Math.floor(start))
  return Math.max(minimum, Math.min(maximum, Math.round(aim - size / 2)))
}

const MOVING_KEYS = ['cropLeft', 'cropTop', 'cropRight', 'cropBottom', 'scaleX', 'scaleY', 'positionX', 'positionY']

export async function animateObsZoom(from, to, sendFrame, signal) {
  if (!from || MOVING_KEYS.every(key => from[key] === to[key])) {
    if (!signal.aborted) await sendFrame(to)
    return
  }
  const start = performance.now()
  while (!signal.aborted) {
    const progress = Math.min(1, (performance.now() - start) / 475)
    const eased = progress * progress * (3 - 2 * progress)
    const transform = { ...to }
    for (const key of MOVING_KEYS) {
      const value = from[key] + (to[key] - from[key]) * eased
      transform[key] = key.startsWith('crop') ? Math.round(value) : value
    }
    await sendFrame(transform)
    if (progress === 1) return
    await new Promise(resolve => setTimeout(resolve, 40))
  }
}
