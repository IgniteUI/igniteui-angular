import { IgxTooltipTargetDirective } from './tooltip-target.directive';
import { IgxTooltipDirective } from './tooltip.directive';

export * from './tooltip.directive';
export * from './tooltip-target.directive';
export * from './tooltip-styles.component';
export { ArrowFit, TooltipPositionStrategy } from './tooltip.common';

/* NOTE: Tooltip directives collection for ease-of-use import in standalone components scenario */
export const IGX_TOOLTIP_DIRECTIVES = [
    IgxTooltipDirective,
    IgxTooltipTargetDirective
] as const;
