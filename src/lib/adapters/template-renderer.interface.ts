/**
 * Interface for template rendering engines
 * Allows swapping between Handlebars, Mustache, EJS, etc.
 */

export interface TemplateContext {
  [key: string]: any;
}

export interface RenderResult {
  output: string;
  missingVariables?: string[];
  errors?: string[];
}

export interface ITemplateRenderer {
  /**
   * Render a template with given context
   */
  render(template: string, context: TemplateContext): Promise<RenderResult>;

  /**
   * Extract variable names from a template
   */
  extractVariables(template: string): string[];

  /**
   * Validate a template syntax
   */
  validateTemplate(template: string): Promise<{ valid: boolean; errors?: string[] }>;

  /**
   * Get the engine name
   */
  getEngineName(): string;
}

/**
 * Simple Mustache-style template renderer
 */
export class SimpleTemplateRenderer implements ITemplateRenderer {
  getEngineName(): string {
    return 'simple-mustache';
  }

  async render(template: string, context: TemplateContext): Promise<RenderResult> {
    const missingVariables: string[] = [];
    const variables = this.extractVariables(template);

    let output = template;

    for (const variable of variables) {
      const value = this.getNestedValue(context, variable);

      if (value === undefined) {
        missingVariables.push(variable);
        // Leave the placeholder in place
      } else {
        const regex = new RegExp(`\\{\\{\\s*${this.escapeRegex(variable)}\\s*\\}\\}`, 'g');
        output = output.replace(regex, String(value));
      }
    }

    return {
      output,
      missingVariables: missingVariables.length > 0 ? missingVariables : undefined,
    };
  }

  extractVariables(template: string): string[] {
    const regex = /\{\{\s*([^}]+)\s*\}\}/g;
    const variables: string[] = [];
    let match;

    while ((match = regex.exec(template)) !== null) {
      variables.push(match[1].trim());
    }

    return [...new Set(variables)]; // Deduplicate
  }

  async validateTemplate(template: string): Promise<{ valid: boolean; errors?: string[] }> {
    const errors: string[] = [];

    // Check for unmatched braces
    const openBraces = (template.match(/\{\{/g) || []).length;
    const closeBraces = (template.match(/\}\}/g) || []).length;

    if (openBraces !== closeBraces) {
      errors.push('Unmatched template braces');
    }

    // Check for empty variable names
    const emptyVars = template.match(/\{\{\s*\}\}/g);
    if (emptyVars) {
      errors.push('Empty variable placeholders found');
    }

    return {
      valid: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined,
    };
  }

  private getNestedValue(obj: any, path: string): any {
    const parts = path.split('.');
    let current = obj;

    for (const part of parts) {
      if (current === null || current === undefined) {
        return undefined;
      }
      current = current[part];
    }

    return current;
  }

  private escapeRegex(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
