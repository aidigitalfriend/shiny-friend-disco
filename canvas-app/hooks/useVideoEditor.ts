/**
 * useVideoEditor — React hook for AI Video Editor
 *
 * Orchestrates: upload → plan → execute → export
 * Connects canvas video API ↔ videoEditorStore ↔ UI
 * (BROWSER SPA: Uses canvasApi, not backend services directly)
 */
import { useCallback } from 'react';
import { useVideoEditorStore } from '../stores/videoEditorStore';
// Import canvas API wrapper for video operations
import canvasApi from '../services/canvasApi';

export function useVideoEditor(userId: string = 'default') {
  const store = useVideoEditorStore();

  // ── Upload video ─────────────────────────────────────────────
  const uploadVideo = useCallback(
    async (file: File) => {
      store.setUploading(true, 0);

      const result = await canvasApi.video.uploadVideo(file);

      if (!result) {
        store.setUploading(false);
        return null;
      }

      // Create project
      const project: VideoProject = {
        id: `vp-${Date.now()}`,
        name: file.name.replace(/\.[^.]+$/, ''),
        sourceFile: result.url,
        outputFiles: [],
        plans: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      store.setProject(project);
      store.setUploading(false);

      // Fetch metadata in background
      const meta = await canvasApi.video.getMetadata(result.url);
      if (meta) {
        store.updateProjectMetadata(meta);
      }

      return project;
    },
    [userId, store]
  );

  // ── Load existing video by URL ───────────────────────────────
  const loadVideo = useCallback(
    async (url: string, name?: string) => {
      const project: VideoProject = {
        id: `vp-${Date.now()}`,
        name: name || 'Imported Video',
        sourceFile: url,
        outputFiles: [],
        plans: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      store.setProject(project);

      const meta = await canvasApi.video.getMetadata(url);
      if (meta) {
        store.updateProjectMetadata(meta);
      }

      return project;
    },
    [store]
  );

  // ── AI Plan from natural language ────────────────────────────
  const planEdit = useCallback(
    async (prompt: string) => {
      if (!store.project) return null;

      store.setPlanning(true);

      const planResult = await canvasApi.video.planVideo(
        store.project.id,
        prompt
      );

      const plan: VideoPlan = {
        id: `plan-${Date.now()}`,
        userPrompt: prompt,
        interpretation: planResult.interpretation,
        steps: planResult.steps.map((s, i) => ({
          id: `step-${Date.now()}-${i}`,
          tool: s.tool,
          action: s.action,
          params: {
            file: store.project!.sourceFile,
            action: s.action,
            options: s.options,
          },
          status: 'pending' as const,
        })),
        status: 'planning',
        createdAt: Date.now(),
      };

      store.setActivePlan(plan);
      store.setPlanning(false);
      store.setActiveTab('timeline');

      return plan;
    },
    [store]
  );

  // ── Apply a preset pipeline ──────────────────────────────────
  const applyPreset = useCallback(
    (preset: VideoPreset) => {
      if (!store.project) return null;

      const plan: VideoPlan = {
        id: `plan-${Date.now()}`,
        userPrompt: `Preset: ${preset.name}`,
        interpretation: preset.description,
        steps: preset.steps.map((s, i) => ({
          id: `step-${Date.now()}-${i}`,
          tool: s.tool,
          action: s.action,
          params: {
            file: store.project!.sourceFile,
            action: s.action,
            options: s.options,
          },
          status: 'pending' as const,
        })),
        status: 'planning',
        createdAt: Date.now(),
      };

      store.setActivePlan(plan);
      store.setActiveTab('timeline');

      return plan;
    },
    [store]
  );

  // ── Execute the active plan ──────────────────────────────────
  const executePlan = useCallback(async () => {
    if (!store.activePlan) return;

    store.updatePlanStatus('executing');
    store.setExecuting(true, 0);

    // Execute plan steps
    for (let stepIndex = 0; stepIndex < store.activePlan.steps.length; stepIndex++) {
      const step = store.activePlan.steps[stepIndex];
      store.updatePlanStep(stepIndex, { status: 'running' });

      try {
        const result = await canvasApi.video.executeVideoTool({
          tool: step.tool,
          action: step.action,
          params: step.params,
        });

        store.updatePlanStep(stepIndex, { status: 'completed', result });
        store.setExecuting(true, stepIndex);

        // If step completed with output, add to project outputs
        if (result) {
          const outputUrl = result.url || result.s3Url || result.outputUrl;
          if (outputUrl) {
            store.addOutputFile({
              url: outputUrl,
              filename: result.filename || `output-${stepIndex}`,
              label: `${step.tool}:${step.action}`,
              format: result.format || 'mp4',
              size: result.size,
            });
            // Update preview to latest output
            store.setPreviewUrl(outputUrl);
          }
        }
      } catch (error) {
        store.updatePlanStep(stepIndex, { 
          status: 'failed', 
          error: error instanceof Error ? error.message : 'Execution error'
        });
      }
    }

    // Determine final status
    const steps = useVideoEditorStore.getState().activePlan?.steps || [];
    const anyFailed = steps.some((s) => s.status === 'failed');
    const allDone = steps.every(
      (s) => s.status === 'completed' || s.status === 'skipped'
    );

    store.updatePlanStatus(
      anyFailed ? 'failed' : allDone ? 'completed' : 'failed'
    );
    store.setExecuting(false);

    // Save to history
    const finalPlan = useVideoEditorStore.getState().activePlan;
    if (finalPlan) {
      store.addToPlanHistory(finalPlan);
    }

    store.setActiveTab('export');
  }, [store]);

  // ── Cancel execution ─────────────────────────────────────────
  const cancelExecution = useCallback(() => {
    store.updatePlanStatus('cancelled');
    store.setExecuting(false);
  }, [store]);

  // ── Run a single tool directly ───────────────────────────────
  const runSingleTool = useCallback(
    async (
      tool: VideoToolName,
      action: string,
      options: Record<string, any> = {}
    ) => {
      if (!store.project) return null;

      const result = await videoEditorService.executeVideoTool(
        tool,
        { file: store.project.sourceFile, action, options },
        userId
      );

      if (result.success && result.data) {
        const r = result.data;
        const outputUrl = r.url || r.s3Url || r.outputUrl;
        if (outputUrl) {
          store.addOutputFile({
            url: outputUrl,
            filename: r.filename || `${tool}-${action}`,
            label: `${tool}:${action}`,
            format: r.format || 'mp4',
            size: r.size,
          });
          store.setPreviewUrl(outputUrl);
        }
      }

      return result;
    },
    [userId, store]
  );

  return {
    // State (from store)
    project: store.project,
    activePlan: store.activePlan,
    planHistory: store.planHistory,
    isUploading: store.isUploading,
    uploadProgress: store.uploadProgress,
    isPlanning: store.isPlanning,
    isExecuting: store.isExecuting,
    currentStepIndex: store.currentStepIndex,
    activeTab: store.activeTab,
    isOpen: store.isOpen,
    previewUrl: store.previewUrl,

    // Actions
    uploadVideo,
    loadVideo,
    planEdit,
    applyPreset,
    executePlan,
    cancelExecution,
    runSingleTool,

    // Store direct setters
    setActiveTab: store.setActiveTab,
    setOpen: store.setOpen,
    setPreviewUrl: store.setPreviewUrl,
    reset: store.reset,
  };
}
