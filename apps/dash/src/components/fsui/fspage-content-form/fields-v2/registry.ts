import type { BaseFieldProps } from "../types";
import type { FieldDefinition, FieldType } from "fastschema";

export type FieldRendererComponent = React.ComponentType<BaseFieldProps>;

/**
 * Options for registering a field renderer
 */
export interface RendererRegistrationOptions {
  /** Priority for default selection (higher = preferred) */
  priority?: number;
  /** Human-readable label for UI display */
  label?: string;
  /** Settings schema - rendered using FieldRenderer */
  settingsFields?: FieldDefinition[];
}

/**
 * Registry entry for a field renderer
 */
export interface RendererEntry {
  /** Renderer name (e.g., 'input', 'color_picker', 'switch') */
  renderer: string;
  /** React component for rendering the field */
  component: FieldRendererComponent;
  /** Priority for default selection (higher = preferred) */
  priority?: number;
  /** Human-readable label for UI display */
  label?: string;
  /** Settings schema - rendered using FieldRenderer */
  settingsFields?: FieldDefinition[];
}

/**
 * Field renderer registry - manages custom field renderers
 *
 * Usage:
 * ```ts
 * // Register a custom renderer
 * fieldRegistry.register('string', 'markdown', MarkdownEditor, { label: 'Markdown Editor' });
 *
 * // Get renderer for a field
 * const Renderer = fieldRegistry.getRenderer(fieldDef);
 * ```
 */
class FieldRendererRegistry {
  private renderers = new Map<string, RendererEntry[]>();

  /**
   * Register a renderer for a field type
   * @param fieldType - The field type (e.g., 'string', 'bool', 'time')
   * @param renderer - Unique name for this renderer
   * @param component - React component to render the field
   * @param options - Registration options (priority, label, settingsFields)
   */
  register(
    fieldType: string,
    renderer: string,
    component: FieldRendererComponent,
    options: RendererRegistrationOptions = {},
  ): void {
    const entries = this.renderers.get(fieldType) ?? [];

    // Remove existing entry with same renderer if exists
    const filtered = entries.filter((e) => e.renderer !== renderer);

    filtered.push({
      renderer,
      component,
      priority: options.priority,
      label: options.label,
      settingsFields: options.settingsFields,
    });

    // Sort by priority (highest first)
    filtered.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));

    this.renderers.set(fieldType, filtered);
  }

  /**
   * Unregister a renderer
   */
  unregister(fieldType: string, renderer: string): void {
    const entries = this.renderers.get(fieldType);
    if (entries) {
      this.renderers.set(
        fieldType,
        entries.filter((e) => e.renderer !== renderer),
      );
    }
  }

  /**
   * Get the renderer component for a field
   * Looks for matching renderer (from zone or field), falls back to default
   * @param fieldDef - Field definition
   * @param renderer - Optional renderer name from zone settings (takes precedence)
   */
  getRenderer(
    fieldDef: FieldDefinition,
    renderer?: string,
  ): FieldRendererComponent | null {
    const entries = this.renderers.get(fieldDef.type);
    if (!entries?.length) {
      return null;
    }

    // Zone-level renderer takes precedence
    if (renderer) {
      const matched = entries.find((e) => e.renderer === renderer);
      if (matched) {
        return matched.component;
      }
    }

    // Return highest priority renderer as default
    return entries[0]?.component ?? null;
  }

  /**
   * Get all registered renderers for a field type
   */
  getRenderers(fieldType: FieldType): RendererEntry[] {
    return this.renderers.get(fieldType) ?? [];
  }

  /**
   * Get a specific renderer entry by fieldType and renderer
   */
  getEntry(fieldType: string, renderer?: string): RendererEntry | undefined {
    const entries = this.renderers.get(fieldType);
    if (!entries?.length || !renderer) {
      return undefined;
    }
    return entries.find((e) => e.renderer === renderer);
  }

  /**
   * Check if a renderer is registered
   */
  hasRenderer(fieldType: string, renderer?: string): boolean {
    const entries = this.renderers.get(fieldType);
    if (!entries?.length) {
      return false;
    }
    if (renderer) {
      return entries.some((e) => e.renderer === renderer);
    }
    return true;
  }

  /**
   * Clear all registrations (useful for testing)
   */
  clear(): void {
    this.renderers.clear();
  }
}

/**
 * Global field renderer registry instance
 *
 * Register custom renderers:
 * ```ts
 * import { fieldRegistry } from './fields-v2';
 *
 * fieldRegistry.register('string', 'my_custom', MyCustomRenderer);
 * ```
 */
export const fieldRegistry = new FieldRendererRegistry();

/**
 * Convenience function to register default renderers
 * Called during app initialization
 */
export function registerDefaultRenderers(
  renderers: Record<string, Record<string, FieldRendererComponent>>,
): void {
  for (const [fieldType, typeRenderers] of Object.entries(renderers)) {
    for (const [renderer, component] of Object.entries(typeRenderers)) {
      fieldRegistry.register(fieldType, renderer, component);
    }
  }
}
