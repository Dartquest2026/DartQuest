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

export function obsZoomTransform(profile, field) {
  const { width, height, baseWidth, baseHeight, sampleWidth, sampleHeight, transform } = profile
  const center = { x: NORMALIZED_CENTER, y: NORMALIZED_CENTER }
  const ring = field[0]
  const sector = DART_ORDER.indexOf(Number(field.slice(1)))
  const radius = { S: (BOARD_MODEL_RADII.outerBull + BOARD_MODEL_RADII.tripleInner) / 2,
    D: (BOARD_MODEL_RADII.doubleInner + BOARD_MODEL_RADII.doubleOuter) / 2,
    T: (BOARD_MODEL_RADII.tripleInner + BOARD_MODEL_RADII.tripleOuter) / 2 }
  const fieldPoint = sector < 0 ? center : normalizedBoardPoint(-Math.PI / 2 + sector * Math.PI / 10, radius[ring])
  const project = point => {
    const mapped = projectPoint(transform, point)
    if (!mapped) throw Error('Der Zoom-Ausschnitt konnte nicht berechnet werden.')
    return { x: mapped.x * width / sampleWidth, y: mapped.y * height / sampleHeight }
  }
  const aim = project(fieldPoint)
  const bull = project(center)
  const rim = project(normalizedBoardPoint(-Math.PI / 2, BOARD_MODEL_RADII.doubleOuter))
  const aspect = baseWidth / baseHeight
  const cropHeight = Math.max(2, Math.floor(Math.min(height, width / aspect, Math.hypot(rim.x - bull.x, rim.y - bull.y) * 0.72)))
  const cropWidth = Math.min(width, Math.max(2, Math.round(cropHeight * aspect)))
  const x = Math.round(Math.max(0, Math.min(width - cropWidth, aim.x - cropWidth / 2)))
  const y = Math.round(Math.max(0, Math.min(height - cropHeight, aim.y - cropHeight / 2)))
  return {
    cropLeft: x, cropTop: y, cropRight: width - x - cropWidth, cropBottom: height - y - cropHeight,
    scaleX: baseWidth / cropWidth, scaleY: baseHeight / cropHeight,
    positionX: 0, positionY: 0, rotation: 0, alignment: 5, boundsType: 'OBS_BOUNDS_NONE',
  }
}
