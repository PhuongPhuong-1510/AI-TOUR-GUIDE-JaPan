import { useEffect, useRef } from 'react';

interface VtuberCanvasProps {
  width?: number;
  height?: number;
  modelConfig: { path: string; scaleFix?: number; yFix?: number };
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
  onModelReady?: (model: any) => void;
  onModelChangeStart?: () => void;
}

export default function VtuberCanvas({
  width = 400,
  height = 600,
  modelConfig,
  onCanvasReady,
  onModelReady,
  onModelChangeStart,
}: VtuberCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<any>(null);
  const currentModelRef = useRef<any>(null);

  const onCanvasReadyRef = useRef(onCanvasReady);
  const onModelReadyRef = useRef(onModelReady);
  const onModelChangeStartRef = useRef(onModelChangeStart);

  useEffect(() => {
    onCanvasReadyRef.current = onCanvasReady;
    onModelReadyRef.current = onModelReady;
    onModelChangeStartRef.current = onModelChangeStart;
  }, [onCanvasReady, onModelReady, onModelChangeStart]);

  useEffect(() => {
    let cancelled = false;

    const destroyCurrentScene = () => {
      if (currentModelRef.current && appRef.current?.stage) {
        try {
          appRef.current.stage.removeChild(currentModelRef.current);
        } catch {}

        try {
          currentModelRef.current.destroy({ children: true });
        } catch (e) {
          console.warn('Lỗi destroy model:', e);
        }

        currentModelRef.current = null;
      }

      if (appRef.current) {
        try {
          appRef.current.destroy(true);
        } catch (e) {
          console.warn('Lỗi destroy app:', e);
        }
        appRef.current = null;
      }

      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };

    const loadModel = async () => {
      

      try {
        onModelChangeStartRef.current?.();

        // Hủy sạch scene cũ trước khi tạo scene mới
        destroyCurrentScene();

        if (!(window as any).Live2DCubismCore) {
          console.error('❌ Cubism Core chưa load');
          return;
        }

        const PIXI = await import('pixi.js');
        (window as any).PIXI = PIXI;

        // @ts-ignore
        const live2dModule = await import('../../../node_modules/pixi-live2d-display/dist/cubism4.js');            
        const Live2DModel =
          live2dModule.Live2DModel || (live2dModule as any).default?.Live2DModel;

        if (!Live2DModel) {
          console.error('❌ Không tìm thấy Live2DModel');
          return;
        }

        if (cancelled) return;

        if (Live2DModel.registerTicker) {
          Live2DModel.registerTicker(PIXI.Ticker);
        }

        const app = new PIXI.Application({
          width,
          height,
          backgroundAlpha: 0,
          antialias: false,
          autoDensity: true,
          resolution: 1,
        });

        if (cancelled) {
          try {
            app.destroy(true);
          } catch {}
          return;
        }

        appRef.current = app;

        const canvas = app.view as HTMLCanvasElement;

        if (containerRef.current && canvas) {
          containerRef.current.innerHTML = '';
          containerRef.current.appendChild(canvas);
          onCanvasReadyRef.current?.(canvas);
        }

        console.log('⏳ Loading model from:', modelConfig.path);
        const newModel = await Live2DModel.from(modelConfig.path, {
          autoInteract: false,
        });

        if (cancelled) {
          try {
            newModel.destroy({ children: true });
          } catch {}
          return;
        }

        app.stage.addChild(newModel);
        currentModelRef.current = newModel;

        const modelW = newModel.internalModel?.originalWidth || newModel.width || width;
        const modelH = newModel.internalModel?.originalHeight || newModel.height || height;

        const baseScale = Math.min(width / modelW, height / modelH) * 0.85;
        const finalScale = baseScale * (modelConfig.scaleFix || 1);

        newModel.scale.set(finalScale);
        newModel.anchor.set(0.5, 0.5);
        newModel.x = width / 2;
        newModel.y = height / 2 + (modelConfig.yFix || 0);

        onModelReadyRef.current?.(newModel);
        console.log('✅ Model Loaded:', modelConfig.path);
      } catch (err: any) {
        console.error('❌ Lỗi nạp model:', err?.message || err);
      } 
    };

    loadModel();

    return () => {
      cancelled = true;
      destroyCurrentScene();
    };
  }, [modelConfig.path, modelConfig.scaleFix, modelConfig.yFix, width, height]);

  return <div ref={containerRef} style={{ width, height, background: 'transparent' }} />;
}