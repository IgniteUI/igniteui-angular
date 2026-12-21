import { ChangeDetectionStrategy, Component, Signal, Type, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { IgxBadgeComponent, IgxBadgeType } from './badge.component';
import { describe, it, expect, beforeEach } from 'vitest';

describe('Badge', () => {
    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [
                InitBadgeComponent,
                InitBadgeWithDefaultsComponent,
                InitBadgeWithIconComponent,
                IgxBadgeComponent,
                InitBadgeWithIconARIAComponent,
                InitBadgeWithDotComponent,
                InitBadgeWithStaticAriaLabelComponent,
                InitBadgeWithBoundRoleAndLabelComponent,
                InitBadgeWithBoundAriaLabelComponent
            ]
        }).compileComponents();
    });

    it('Initializes outlined badge of type error', () => {
        const { fixture, badge } = createComponent(InitBadgeComponent);

        expect(badge.value).toBeTruthy();
        expect(badge.type).toBeTruthy();
        expect(badge.outlined).toBeTruthy();

        expect(fixture.debugElement.query(By.css('.igx-badge'))).toBeTruthy();
        expect(fixture.debugElement.query(By.css('.igx-badge--error'))).toBeTruthy();
        expect(fixture.debugElement.query(By.css('.igx-badge--outlined'))).toBeTruthy();

        expect(badge.value).toMatch('22');
        expect(badge.type).toMatch('error');
    });

    it('Initializes badge with id', () => {
        const { fixture, badge, hostElement } = createComponent(InitBadgeComponent);

        expect(badge.id).toContain('igx-badge-');
        expect(hostElement.id).toContain('igx-badge-');

        expect(badge.id).toContain('igx-badge-');
        expect(hostElement.id).toContain('igx-badge-');

        badge.id = 'customBadge';
        detectChanges(fixture);

        expect(badge.id).toBe('customBadge');
        expect(hostElement.id).toBe('customBadge');
    });

    it('Initializes badge defaults', () => {
        const { fixture, badge } = createComponent(InitBadgeWithDefaultsComponent);

        expect(badge.value).toMatch('');
        expect(badge.icon).toBeFalsy();
        expect(badge.outlined).toBeFalsy();

        expect(fixture.debugElement.query(By.css('.igx-badge'))).toBeTruthy();
        expect(fixture.debugElement.query(By.css('.igx-badge--icon'))).toBeFalsy();
        expect(fixture.debugElement.query(By.css('.igx-badge--outlined'))).toBeFalsy();
    });

    it('Initializes badge with icon', () => {
        const { fixture, badge } = createComponent(InitBadgeWithIconComponent);

        expect(badge.icon === 'person').toBeTruthy();
        expect(badge.type === IgxBadgeType.INFO).toBeTruthy();
        expect(badge.value === '').toBeTruthy();

        expect(fixture.debugElement.query(By.css('.igx-badge'))).toBeTruthy();
        expect(fixture.debugElement.query(By.css('.igx-badge--info'))).toBeTruthy();
    });

    it('Initializes badge with icon ARIA', () => {
        const { fixture, badge } = createComponent(InitBadgeWithIconARIAComponent);

        const expectedDescription = `${badge.type} type badge with icon type ${badge.icon}`;
        expect(badge.roleDescription).toMatch(expectedDescription);

        const container = fixture.nativeElement.querySelectorAll('.igx-badge')[0];
        expect(container.getAttribute('aria-roledescription')).toMatch(expectedDescription);
        expect(container.getAttribute('role')).toBe('note');
        expect(container.getAttribute('aria-label')).toBe('Live status');
    });

    it('Initializes badge with dot property', () => {
        const { fixture, badge } = createComponent(InitBadgeWithDotComponent);

        expect(badge.dot).toBeTruthy();
        expect(fixture.debugElement.query(By.css('.igx-badge--dot'))).toBeTruthy();
    });

    it('Initializes success badge as dot', () => {
        const { fixture, badge } = createComponent(InitBadgeWithDotComponent);

        expect(badge.type).toBe(IgxBadgeType.SUCCESS);
        expect(badge.dot).toBeTruthy();
        expect(fixture.debugElement.query(By.css('.igx-badge--dot'))).toBeTruthy();
        expect(fixture.debugElement.query(By.css('.igx-badge--success'))).toBeTruthy();
    });

    describe('Accessibility', () => {
        it('applies the default role and aria-label and updates them when set in code', () => {
            const { fixture, badge, hostElement } = createComponent(InitBadgeWithDefaultsComponent);

            expect(hostElement.getAttribute('role')).toBe('status');
            expect(hostElement.getAttribute('aria-label')).toBe('badge');

            badge.role = 'note';
            badge.label = 'Live status';
            detectChanges(fixture);

            expect(hostElement.getAttribute('role')).toBe('note');
            expect(hostElement.getAttribute('aria-label')).toBe('Live status');
        });

        it('keeps a static aria-label set on the host', () => {
            const { badge, hostElement } = createComponent(InitBadgeWithStaticAriaLabelComponent);

            expect(badge.label).toBe('Live status');
            expect(hostElement.getAttribute('aria-label')).toBe('Live status');
        });

        it('updates the host through [role] and [label] bindings', () => {
            const { fixture, hostElement } = createComponent(InitBadgeWithBoundRoleAndLabelComponent);

            expect(hostElement.getAttribute('role')).toBe('note');
            expect(hostElement.getAttribute('aria-label')).toBe('Live status');

            fixture.componentInstance.role = 'img';
            fixture.componentInstance.label = 'Offline';
            detectChanges(fixture);

            expect(hostElement.getAttribute('role')).toBe('img');
            expect(hostElement.getAttribute('aria-label')).toBe('Offline');
        });

        it('updates the host through an [aria-label] binding', () => {
            const { fixture, badge, hostElement } = createComponent(InitBadgeWithBoundAriaLabelComponent);

            expect(hostElement.getAttribute('aria-label')).toBe('Live status');

            fixture.componentInstance.label = 'Offline';
            detectChanges(fixture);

            expect(badge.label).toBe('Offline');
            expect(hostElement.getAttribute('aria-label')).toBe('Offline');

            fixture.componentInstance.label = null;
            detectChanges(fixture);

            expect(badge.label).toBe('badge');
            expect(hostElement.getAttribute('aria-label')).toBe('badge');
        });
    });
});

@Component({
    template: `<igx-badge type="error" value="22" outlined></igx-badge>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxBadgeComponent]
})
class InitBadgeComponent {
    public badge = viewChild.required(IgxBadgeComponent);
}

@Component({
    template: `<igx-badge></igx-badge>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxBadgeComponent]
})
class InitBadgeWithDefaultsComponent {
    public badge = viewChild.required(IgxBadgeComponent);
}

@Component({
    template: `<igx-badge icon="person" type="info"></igx-badge>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxBadgeComponent]
})
class InitBadgeWithIconComponent {
    public badge = viewChild.required(IgxBadgeComponent);
}

@Component({
    template: `<igx-badge icon="person" role="note" label="Live status"></igx-badge>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxBadgeComponent]
})
class InitBadgeWithIconARIAComponent {
    public badge = viewChild.required(IgxBadgeComponent);
}

@Component({
    template: `<igx-badge dot type="success"></igx-badge>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxBadgeComponent]
})
class InitBadgeWithDotComponent {
    public badge = viewChild.required(IgxBadgeComponent);
}

@Component({
    template: `<igx-badge type="success" shape="square" [dot]="true" aria-label="Live status"></igx-badge>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxBadgeComponent]
})
class InitBadgeWithStaticAriaLabelComponent {
    public badge = viewChild.required(IgxBadgeComponent);
}

@Component({
    template: `<igx-badge [role]="role" [label]="label"></igx-badge>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxBadgeComponent]
})
class InitBadgeWithBoundRoleAndLabelComponent {
    public badge = viewChild.required(IgxBadgeComponent);
    public role = 'note';
    public label = 'Live status';
}

@Component({
    template: `<igx-badge [aria-label]="label"></igx-badge>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxBadgeComponent]
})
class InitBadgeWithBoundAriaLabelComponent {
    public badge = viewChild.required(IgxBadgeComponent);
    public label: string | null = 'Live status';
}

function createComponent<T extends { badge: Signal<IgxBadgeComponent> }>(component: Type<T>) {
    const fixture = TestBed.createComponent(component);
    fixture.detectChanges();

    return {
        fixture,
        badge: fixture.componentInstance.badge(),
        hostElement: fixture.debugElement.query(By.directive(IgxBadgeComponent)).nativeElement
    };
}

function detectChanges<T>(fixture: ComponentFixture<T>) {
    fixture.changeDetectorRef.detectChanges();
}
