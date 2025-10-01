import type { AssetContainer, Engine } from '@babylonjs/core'
import type { IMmdWasmInstance, MmdMesh, MmdWasmAnimation, MmdWasmModel } from 'babylon-mmd'
import type { PmLoader } from 'babylon-mmd/esm/Loader/pmLoader'
import type { MMDLoadFiles } from '@/types/mmd'
import type { ListFile } from '@/utils/fs'
import {
  ArcRotateCamera,
  Color3,
  Color4,
  CreateGround,
  DirectionalLight,
  LoadAssetContainerAsync,
  Scene,
  ShadowGenerator,
  TransformNode,
  Vector3,
} from '@babylonjs/core'
import * as BABYLON from '@babylonjs/core'
import { ShadowOnlyMaterial } from '@babylonjs/materials/shadowOnly/shadowOnlyMaterial'
import * as fs from '@tauri-apps/plugin-fs'
import {
  BpmxLoader,
  BvmdLoader,
  GetMmdWasmInstance,
  MmdStandardMaterialBuilder,
  MmdWasmInstanceTypeMPR,
  MmdWasmPhysics,
  MmdWasmRuntime,
  MmdWasmRuntimeAnimationEvaluationType,
  PmdLoader,
  PmxLoader,
  SdefInjector,
  VmdLoader,
  VpdLoader,
} from 'babylon-mmd'
// for use Ammo.js physics engine, uncomment following line.
// import ammoPhysics from "babylon-mmd/esm/Runtime/Physics/External/ammo.wasm";
// import { MmdPlayerControl } from 'babylon-mmd/esm/Runtime/Util/mmdPlayerControl'
import { defineStore } from 'pinia'
import { ref, shallowReactive } from 'vue'
import { useStore } from '.'
import { useAiStore } from './ai'
import { useSettingStore } from './setting'
import '@babylonjs/loaders/OBJ/index'
import '@babylonjs/loaders/STL/index'
import '@babylonjs/core/Loading/loadingScreen'
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent'
import '@babylonjs/core/Helpers/sceneHelpers'
import '@babylonjs/core/Materials/Node/Blocks'
import 'babylon-mmd/esm/Loader/Optimized/bpmxLoader'
import 'babylon-mmd/esm/Loader/pmxLoader'
import 'babylon-mmd/esm/Loader/pmdLoader'
import 'babylon-mmd/esm/Loader/mmdOutlineRenderer'
import 'babylon-mmd/esm/Runtime/Animation/mmdRuntimeCameraAnimation'
import 'babylon-mmd/esm/Runtime/Optimized/Animation/mmdWasmRuntimeModelAnimation'
import 'babylon-mmd/esm/Runtime/Animation/mmdRuntimeModelAnimation'
import 'babylon-mmd/esm/Runtime/Animation/mmdRuntimeModelAnimationContainer'
import 'babylon-mmd/esm/Runtime/Animation/mmdCompositeRuntimeModelAnimation'

export const useMMDStore = defineStore('mmd', () => {
  const store = useStore()
  const settingStore = useSettingStore()

  const canvas = ref<HTMLCanvasElement>()
  const engine = ref<Engine>()
  const scene = ref<Scene>()
  const assetContainers = ref<AssetContainer[]>([])
  const mmdRuntime = ref<MmdWasmRuntime>()

  const mmdModels = ref<MmdWasmModel[]>([])
  const pmxLoader = ref<PmxLoader>()
  const bpmxLoader = ref<BpmxLoader>()
  const pmdLoader = ref<PmdLoader>()
  const bvmdLoader = ref<BvmdLoader>()
  const vmdLoader = ref<VmdLoader>()
  const vpdLoader = ref<VpdLoader>()

  const config = shallowReactive({
    materialBuilder: null as MmdStandardMaterialBuilder | null,
    mmdRoot: null as TransformNode | null,
    arcRotateCamera: null as ArcRotateCamera | null,
    directionalLight: null as DirectionalLight | null,
    shadowGenerator: null as ShadowGenerator | null,
    mmdWasmInstance: null as IMmdWasmInstance | null,

  })

  // 新增：保存动画数据和状态
  // const savedAnimations = ref<Map<MmdRuntimeAnimationHandle, MmdAnimation | any>>(new Map())
  const currentAnimationName = ref<MmdWasmAnimation | null>()
  const isAnimationPlaying = ref<boolean>(false)

  async function createEngine(canvas: HTMLCanvasElement) {
    engine.value = new BABYLON.Engine(canvas, true)
    // engine.value = new BABYLON.Engine(canvas, true, {}, true)
    SdefInjector.OverrideEngineCreateEffect(engine.value)

    // get bpmx loader and set some configurations.
    const materialBuilder = new MmdStandardMaterialBuilder()
    config.materialBuilder = materialBuilder
    // if you want override texture loading, uncomment following lines.
    // materialBuilder.loadDiffuseTexture = (): void => { /* do nothing */ };
    // materialBuilder.loadSphereTexture = (): void => { /* do nothing */ };
    // materialBuilder.loadToonTexture = (): void => { /* do nothing */ };

    // if you dont need outline rendering, comment out following line.
    // materialBuilder.loadOutlineRenderingProperties = (): void => { /* do nothing */ };

    scene.value = new Scene(engine.value)
    scene.value.clearColor = new Color4(0, 0, 0, 0)
    scene.value.ambientColor = new Color3(0.5, 0.5, 0.5)
    const mmdRoot = new TransformNode('mmdRoot', scene.value)
    config.mmdRoot = mmdRoot
    mmdRoot.position.z = 0

    const camera = new ArcRotateCamera('ArcRotateCamera', 0, 0, 32, new Vector3(0, 12, 0), scene.value)
    config.arcRotateCamera = camera
    camera.setPosition(new Vector3(0, 19, -32))
    camera.attachControl()
    camera.inertia = 0.8
    camera.speed = 10
    camera.parent = mmdRoot

    scene.value.activeCameras = [camera]

    // for same result with mmd, we should use only directional light but if you want to use hemispheric light, uncomment following lines.
    // const hemisphericLight = new HemisphericLight('HemisphericLight', new Vector3(0, 1, 0), scene.value)
    // hemisphericLight.intensity = 0.4
    // hemisphericLight.specular = new Color3(0, 0, 0)
    // hemisphericLight.groundColor = new Color3(1, 1, 1)

    const directionalLight = new DirectionalLight('DirectionalLight', new Vector3(0.5, -1, 1), scene.value)
    config.directionalLight = directionalLight

    // 降低灯光强度
    directionalLight.intensity = 0.9 // 从1.0降低到0.6

    // directionalLight.specular = new Color3(0.3, 0.3, 0.4) // 降低高光强度

    // 设置视锥体优化阴影渲染
    directionalLight.autoCalcShadowZBounds = true
    directionalLight.autoUpdateExtends = true
    directionalLight.shadowOrthoScale = 0.1

    // 增强阴影生成器设置
    const shadowGenerator = new ShadowGenerator(2048, directionalLight, true) // 提高阴影贴图分辨率
    config.shadowGenerator = shadowGenerator
    shadowGenerator.transparencyShadow = true
    shadowGenerator.usePercentageCloserFiltering = true
    shadowGenerator.usePoissonSampling = true // 添加泊松采样让阴影边缘更柔和
    shadowGenerator.forceBackFacesOnly = true
    shadowGenerator.filteringQuality = ShadowGenerator.QUALITY_HIGH // 提高阴影质量
    shadowGenerator.frustumEdgeFalloff = 2 // 减小边缘衰减让阴影更清晰

    // 调整阴影参数增强立体感
    shadowGenerator.depthScale = 50 // 增加深度缩放
    shadowGenerator.bias = 0.001 // 调整阴影偏移防止阴影失真

    // 地面阴影材质设置
    const ground = CreateGround('ground1', { width: 100, height: 100, subdivisions: 2, updatable: false }, scene.value)
    const shadowOnlyMaterial = ground.material = new ShadowOnlyMaterial('shadowOnly', scene.value)
    shadowOnlyMaterial.activeLight = directionalLight
    shadowOnlyMaterial.alpha = 0.5 // 稍微增加阴影透明度
    ground.receiveShadows = true
    ground.parent = mmdRoot

    // // 可选：添加环境光来补充照明，减少对比度
    // const ambientLight = new HemisphericLight('ambientLight', new Vector3(0, 1, 0), scene.value)
    // ambientLight.intensity = 0.3 // 柔和的环境光
    // ambientLight.diffuse = new Color3(0.8, 0.8, 0.9) // 冷色调环境光
    // ambientLight.specular = new Color3(0.2, 0.2, 0.3) // 低强度高光

    // // 可选：添加填充光来增强立体感
    // const fillLight = new DirectionalLight('fillLight', new Vector3(-0.5, -0.5, -0.5), scene.value)
    // fillLight.intensity = 0.2 // 很弱的填充光
    // fillLight.diffuse = new Color3(0.9, 0.85, 0.8) // 暖色调作为对比

    // show loading screen
    // engine.value.displayLoadingUI()

    bpmxLoader.value = new BpmxLoader()
    bpmxLoader.value.loggingEnabled = false
    pmxLoader.value = new PmxLoader()
    pmxLoader.value.loggingEnabled = false
    pmdLoader.value = new PmdLoader()
    pmdLoader.value.loggingEnabled = false
    vmdLoader.value = new VmdLoader(scene.value)
    vmdLoader.value.loggingEnabled = false
    bvmdLoader.value = new BvmdLoader(scene.value)
    bvmdLoader.value.loggingEnabled = false
    vpdLoader.value = new VpdLoader(scene.value)
    vpdLoader.value.loggingEnabled = false

    // const mmdWasmInstanceRef = await GetMmdWasmInstance(new MmdWasmInstanceTypeMPR())
    // mmdRuntime.value = new MmdWasmRuntime(mmdWasmInstanceRef, scene.value, new MmdWasmPhysics(scene.value))
    // mmdRuntime.register(scene)
    const mmdWasmInstance = await GetMmdWasmInstance(new MmdWasmInstanceTypeMPR())
    // const mmdWasmInstance = await GetMmdWasmInstance(new MmdWasmInstanceTypeSPR())
    config.mmdWasmInstance = mmdWasmInstance
    // create mmd runtime with physics
    mmdRuntime.value = new MmdWasmRuntime(mmdWasmInstance, scene.value, new MmdWasmPhysics(scene.value))
    // In buffered mode, application can perform animation evaluation and rendering in parallel. but animation evaluation is one frame delayed.
    mmdRuntime.value.evaluationType = MmdWasmRuntimeAnimationEvaluationType.Buffered
    mmdRuntime.value.loggingEnabled = false
    mmdRuntime.value.register(scene.value)
    mmdRuntime.value.onPauseAnimationObservable.add(async () => {
      if (settingStore.aiEnabled) {
        const aiStore = useAiStore()
        aiStore.generate()
      }
      else {
        if (settingStore.actionLoopMode === 'list') {
          if (mmdModels.value.length) {
            const mmdModel = mmdModels.value[0]
            const index = store.animationLists.findIndex(f => f.name === mmdModel.currentAnimation?.animation.name)
            const nextIndex = index < store.animationLists.length - 1 ? index + 1 : 0
            await store.loadAnimation(store.animationLists[nextIndex])
          }
        }
        else if (settingStore.actionLoopMode === 'single') {
          await mmdRuntime.value?.playAnimation()
          mmdRuntime.value?.seekAnimation(0)
        }
      }
    })
    // mmdRuntime.value.playAnimation()
    engine.value.runRenderLoop(() => {
      scene.value?.render()
    })
    return engine
  }

  async function getFileData(file: ListFile) {
    if (file.isDirectory) {
      return null
    }
    const data = await fs.readFile(file.path, { baseDir: fs.BaseDirectory.AppData })
    return data
  }

  async function _loadFormatModel(loadFiles: MMDLoadFiles, suffix: string, loader?: PmLoader) {
    if (!scene.value) {
      throw new Error('Scene is not initialized')
    }
    if (!loader) {
      throw new Error(`${suffix} loader is not initialized`)
    }
    if (!loadFiles.listFiles.find(file => file.name.toLowerCase().endsWith(suffix))) {
      throw new Error(`${suffix} file not found`)
    }
    const files: File[] = []

    await Promise.all(loadFiles.listFiles.map(async (f) => {
      const data = await getFileData(f)
      if (data) {
        const file = new File([data], f.name)
        Object.defineProperty(file, 'webkitRelativePath', {
          value: f.path,
          writable: false,
          enumerable: true,
        })
        files.push(file)
      }
    }))
    saveCurrentAnimationState()
    if (mmdModels.value?.length) {
      for (const mmdModel of mmdModels.value) {
        mmdRuntime.value?.destroyMmdModel(mmdModel as MmdWasmModel)
        mmdModel.mesh.dispose()
      }
      mmdModels.value = []
    }

    assetContainers.value?.forEach((container) => {
      container.dispose()
    })
    assetContainers.value = []

    let mmdMesh: MmdMesh | undefined

    for (const file of files) {
      if (file.name.toLowerCase().endsWith(suffix)) {
        const assetContainer = await LoadAssetContainerAsync(
          file,
          scene.value,
          {
            rootUrl: file.webkitRelativePath.substring(0, file.webkitRelativePath.lastIndexOf('/') + 1),
            pluginOptions: {
              mmdmodel: {
                referenceFiles: files,
                materialBuilder: config.materialBuilder,
                loggingEnabled: false,
              },
            },
          },
        )
        assetContainers.value.push(assetContainer)

        assetContainer.addAllToScene()
        mmdMesh = assetContainer.meshes[0] as MmdMesh
        config.shadowGenerator?.addShadowCaster(mmdMesh)
        const mmdModel = mmdRuntime.value?.createMmdModel(mmdMesh, {
          buildPhysics: {
            disableOffsetForConstraintFrame: true,
          },
        })
        if (mmdModel) {
          mmdModels.value.push(mmdModel)
          break // 只载入一个model
        }
      }
    }

    // 恢复动画状态
    await restoreAnimationState()

    return mmdMesh
  }

  async function loadPmxModel(loadFiles: MMDLoadFiles) {
    return await _loadFormatModel(loadFiles, '.pmx', pmxLoader.value)
  }

  async function loadBpmxModel(loadFiles: MMDLoadFiles) {
    // 测试能不能行
    return await _loadFormatModel(loadFiles, '.bpmx', bpmxLoader.value as any)
  }

  async function loadPmdModel(loadFiles: MMDLoadFiles) {
    return await _loadFormatModel(loadFiles, '.pmd', pmdLoader.value)
  }

  async function _loadFormatAnimation(loadFiles: MMDLoadFiles, suffix: string, loader?: VmdLoader | VpdLoader) {
    if (!scene.value) {
      throw new Error('Scene is not initialized')
    }
    if (!loader) {
      throw new Error(`${suffix} loader is not initialized`)
    }
    if (!mmdModels.value.length) {
      throw new Error('MMD model is not initialized')
    }
    const file = loadFiles.listFiles.find(file => file.name.endsWith(suffix) && !file.isDirectory)
    if (!file) {
      throw new Error(`${suffix} file not found`)
    }
    for (const file of loadFiles.listFiles) {
      if (file.name.endsWith(suffix) && !file.isDirectory) {
        for (const mmdModel of mmdModels.value) {
          const animation = Array.from(
            mmdModel.runtimeAnimations.entries(),
          )
            .find(([_handler, animation]) => animation.animation.name === loadFiles.name)
          if (!animation) {
            const data = await getFileData(file)
            if (loader instanceof VmdLoader) {
              const newMmdAnimation = await loader.loadFromBufferAsync(loadFiles.name, data!.buffer)
              const modelRuntimeAnimationHandle = mmdModel.createRuntimeAnimation(newMmdAnimation)
              mmdModel.setRuntimeAnimation(modelRuntimeAnimationHandle)
              await mmdRuntime.value?.playAnimation()
              mmdRuntime.value?.seekAnimation(0)
              return newMmdAnimation
            }
            else if (loader instanceof VpdLoader) {
              const newMmdAnimation = loader.loadFromBuffer(loadFiles.name, data!.buffer)
              const modelRuntimeAnimationHandle = mmdModel.createRuntimeAnimation(newMmdAnimation)
              mmdModel.setRuntimeAnimation(modelRuntimeAnimationHandle)
              await mmdRuntime.value?.playAnimation()
              mmdRuntime.value?.seekAnimation(0)
              return newMmdAnimation
            }
          }
          else {
            mmdModel.setRuntimeAnimation(animation[0])
            await mmdRuntime.value?.playAnimation()
            mmdRuntime.value?.seekAnimation(0)
            return animation[1].animation
          }
        }
      }
    }

    // const animation = Array.from(
    //   mmdModel.value.runtimeAnimations.entries(),
    // )
    //   .find(([_handler, animation]) => animation.animation.name === loadFiles.name)
    // if (!animation) {
    //   const data = await getFileData(file)
    //   if (loader instanceof VmdLoader) {
    //     const newMmdAnimation = await loader.loadFromBufferAsync(loadFiles.name, data!.buffer)
    //     const modelRuntimeAnimationHandle = mmdModel.value.createRuntimeAnimation(newMmdAnimation)
    //     mmdModel.value.setRuntimeAnimation(modelRuntimeAnimationHandle)
    //     await mmdRuntime.value?.playAnimation()
    //     mmdRuntime.value?.seekAnimation(0)
    //     return newMmdAnimation
    //   }
    //   else if (loader instanceof VpdLoader) {
    //     const newMmdAnimation = loader.loadFromBuffer(loadFiles.name, data!.buffer)
    //     const modelRuntimeAnimationHandle = mmdModel.value.createRuntimeAnimation(newMmdAnimation)
    //     mmdModel.value.setRuntimeAnimation(modelRuntimeAnimationHandle)
    //     await mmdRuntime.value?.playAnimation()
    //     mmdRuntime.value?.seekAnimation(0)
    //     return newMmdAnimation
    //   }
    // }
    // else {
    //   mmdModel.value?.setRuntimeAnimation(animation[0])
    //   await mmdRuntime.value?.playAnimation()
    //   mmdRuntime.value?.seekAnimation(0)
    //   return animation[1].animation
    // }
  }

  async function loadVmdAnimation(loadFiles: MMDLoadFiles) {
    return await _loadFormatAnimation(loadFiles, '.vmd', vmdLoader.value)
  }

  async function loadVpdAnimation(loadFiles: MMDLoadFiles) {
    return await _loadFormatAnimation(loadFiles, '.vpd', vpdLoader.value)
  }

  async function loadModelFile(file: MMDLoadFiles) {
    const mapper = {
      pmx: loadPmxModel,
      bpmx: loadBpmxModel,
      pmd: loadPmdModel,
    }
    for (const [modelType, modelFunc] of Object.entries(mapper)) {
      const mainFile = file.listFiles.find(file => file.name.toLowerCase().endsWith(`.${modelType}`))
      if (mainFile) {
        return await modelFunc(file)
      }
    }
  }

  async function loadAnimationFile(file: MMDLoadFiles) {
    const mapper = {
      vmd: loadVmdAnimation,
      vpd: loadVpdAnimation,
    }
    for (const [modelType, modelFunc] of Object.entries(mapper)) {
      const mainFile = file.listFiles.find(file => file.name.endsWith(`.${modelType}`))
      if (mainFile) {
        const loadFiles = {
          name: file.name,
          listFiles: file.listFiles,
        }
        return await modelFunc(loadFiles)
      }
    }
  }

  // 新增：保存当前动画状态
  function saveCurrentAnimationState() {
    if (!mmdModels.value.length) {
      currentAnimationName.value = undefined
      isAnimationPlaying.value = false
    }
    else {
      const mmdModel = mmdModels.value[0]
      if (mmdModel && mmdModel.currentAnimation) {
        currentAnimationName.value = mmdModel.currentAnimation.animation as MmdWasmAnimation
        isAnimationPlaying.value = mmdRuntime.value?.isAnimationPlaying || false
      }
    }
  }

  // 新增：恢复动画状态
  async function restoreAnimationState() {
    if (!mmdModels.value.length)
      return
    // 如果之前有正在播放的动画，则恢复播放
    if (currentAnimationName.value) {
      for (const mmdModel of mmdModels.value) {
        const handler = mmdModel.createRuntimeAnimation(currentAnimationName.value)
        mmdModel.setRuntimeAnimation(handler)
        if (isAnimationPlaying.value) {
          await mmdRuntime.value?.playAnimation()
        }
      }
    }
  }

  return {
    canvas,
    engine,

    createEngine,
    loadModelFile,
    loadAnimationFile,
  }
})
