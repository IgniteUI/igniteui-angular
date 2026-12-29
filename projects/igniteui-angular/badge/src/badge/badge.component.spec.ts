import { Component, ViewChild } from '@angular/core';
import { TestBed, waitForAsync } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { IgxBadgeComponent, IgxBadgeType } from './badge.component';

describe('Badge', () => {
    beforeEach(waitForAsync(() => {
        TestBed.configureTestingModule({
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
    }));

    it('Initializes outlined badge of type error', () => {
        const fixture = TestBed.createComponent(InitBadgeComponent);
        fixture.detectChanges();
        const badge = fixture.componentInstance.badge;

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
        const fixture = TestBed.createComponent(InitBadgeComponent);
        fixture.detectChanges();
        const badge = fixture.componentInstance.badge;
        const domBadge = fixture.debugElement.query(By.css('igx-badge')).nativeElement;

        expect(badge.id).toContain('igx-badge-');
        expect(domBadge.id).toContain('igx-badge-');

        badge.id = 'customBadge';
        fixture.detectChanges();

        expect(badge.id).toBe('customBadge');
        expect(domBadge.id).toBe('customBadge');
    });

    it('Initializes badge defaults', () => {
        const fixture = TestBed.createComponent(InitBadgeWithDefaultsComponent);
        fixture.detectChanges();
        const badge = fixture.componentInstance.badge;

        expect(badge.value).toMatch('');
        expect(badge.icon).toBeFalsy();
        expect(badge.outlined).toBeFalsy();

        expect(fixture.debugElement.query(By.css('.igx-badge'))).toBeTruthy();
        expect(fixture.debugElement.query(By.css('.igx-badge--icon'))).toBeFalsy();
        expect(fixture.debugElement.query(By.css('.igx-badge--outlined'))).toBeFalsy();
    });

    it('Initializes badge with icon', () => {
        const fixture = TestBed.createComponent(InitBadgeWithIconComponent);
        fixture.detectChanges();
        const badge = fixture.componentInstance.badge;

        expect(badge.icon === 'person').toBeTruthy();
        expect(badge.type === IgxBadgeType.INFO).toBeTruthy();
        expect(badge.value === '').toBeTruthy();

        expect(fixture.debugElement.query(By.css('.igx-badge'))).toBeTruthy();
        expect(fixture.debugElement.query(By.css('.igx-badge--info'))).toBeTruthy();
    });

    it('Initializes badge with icon ARIA', () => {
        const fixture = TestBed.createComponent(InitBadgeWithIconARIAComponent);
        fixture.detectChanges();
        const badge = fixture.componentInstance.badge;

        const expectedDescription = `${badge.type} type badge with icon type ${badge.icon}`;
        expect(badge.roleDescription).toMatch(expectedDescription);

        const container = fixture.nativeElement.querySelectorAll('.igx-badge')[0];
        expect(container.getAttribute('aria-roledescription')).toMatch(expectedDescription);
        // static role and label inputs are applied and leave aria-roledescription unchanged
        expect(container.getAttribute('role')).toBe('note');
        expect(container.getAttribute('aria-label')).toBe('Live status');
    });

    it('Initializes badge with dot property', () => {
        const fixture = TestBed.createComponent(InitBadgeWithDotComponent);
        fixture.detectChanges();
        const badge = fixture.componentInstance.badge;

        expect(badge.dot).toBeTruthy();
        expect(fixture.debugElement.query(By.css('.igx-badge--dot'))).toBeTruthy();
    });

    it('Initializes success badge as dot', () => {
        const fixture = TestBed.createComponent(InitBadgeWithDotComponent);
        fixture.detectChanges();
        const badge = fixture.componentInstance.badge;

        expect(badge.type).toBe(IgxBadgeType.SUCCESS);
        expect(badge.dot).toBeTruthy();
        expect(fixture.debugElement.query(By.css('.igx-badge--dot'))).toBeTruthy();
        expect(fixture.debugElement.query(By.css('.igx-badge--success'))).toBeTruthy();
    });

    describe('Accessibility', () => {
        it('applies the default role and aria-label and updates them when set in code', () => {
            const fixture = TestBed.createComponent(InitBadgeWithDefaultsComponent);
            fixture.detectChanges();
            const badge = fixture.componentInstance.badge;
            const domBadge = fixture.debugElement.query(By.css('igx-badge')).nativeElement;

            expect(domBadge.getAttribute('role')).toBe('status');
            expect(domBadge.getAttribute('aria-label')).toBe('badge');

            badge.role = 'note';
            badge.label = 'Live status';
            fixture.detectChanges();

            expect(domBadge.getAttribute('role')).toBe('note');
            expect(domBadge.getAttribute('aria-label')).toBe('Live status');
        });

        it('keeps a static aria-label set on the host', () => {
            const fixture = TestBed.createComponent(InitBadgeWithStaticAriaLabelComponent);
            fixture.detectChanges();
            const badge = fixture.componentInstance.badge;
            const domBadge = fixture.debugElement.query(By.css('igx-badge')).nativeElement;

            expect(badge.label).toBe('Live status');
            expect(domBadge.getAttribute('aria-label')).toBe('Live status');
        });

        it('updates the host through [role] and [label] bindings', () => {
            const fixture = TestBed.createComponent(InitBadgeWithBoundRoleAndLabelComponent);
            fixture.detectChanges();
            const domBadge = fixture.debugElement.query(By.css('igx-badge')).nativeElement;

            expect(domBadge.getAttribute('role')).toBe('note');
            expect(domBadge.getAttribute('aria-label')).toBe('Live status');

            fixture.componentInstance.role = 'img';
            fixture.componentInstance.label = 'Offline';
            fixture.detectChanges();

            expect(domBadge.getAttribute('role')).toBe('img');
            expect(domBadge.getAttribute('aria-label')).toBe('Offline');
        });

        it('updates the host through an [aria-label] binding', () => {
            const fixture = TestBed.createComponent(InitBadgeWithBoundAriaLabelComponent);
            fixture.detectChanges();
            const badge = fixture.componentInstance.badge;
            const domBadge = fixture.debugElement.query(By.css('igx-badge')).nativeElement;

            expect(domBadge.getAttribute('aria-label')).toBe('Live status');

            fixture.componentInstance.label = 'Offline';
            fixture.detectChanges();

            expect(badge.label).toBe('Offline');
            expect(domBadge.getAttribute('aria-label')).toBe('Offline');

            fixture.componentInstance.label = null;
            fixture.detectChanges();

            expect(badge.label).toBe('badge');
            expect(domBadge.getAttribute('aria-label')).toBe('badge');
        });
    });
});

@Component({
    template: `<igx-badge type="error" value="22" outlined></igx-badge>`,
    imports: [IgxBadgeComponent]
})
class InitBadgeComponent {
    @ViewChild(IgxBadgeComponent, { static: true }) public badge: IgxBadgeComponent;
}

@Component({
    template: `<igx-badge></igx-badge>`,
    imports: [IgxBadgeComponent]
})
class InitBadgeWithDefaultsComponent {
    @ViewChild(IgxBadgeComponent, { static: true }) public badge: IgxBadgeComponent;
}

@Component({
    template: `<igx-badge icon="person" type="info"></igx-badge>`,
    imports: [IgxBadgeComponent]
})
class InitBadgeWithIconComponent {
    @ViewChild(IgxBadgeComponent, { static: true }) public badge: IgxBadgeComponent;
}

@Component({
    template: `<igx-badge icon="person" role="note" label="Live status"></igx-badge>`,
    imports: [IgxBadgeComponent]
})
class InitBadgeWithIconARIAComponent {
    @ViewChild(IgxBadgeComponent, { static: true }) public badge: IgxBadgeComponent;
}

@Component({
    template: `<igx-badge dot type="success"></igx-badge>`,
    imports: [IgxBadgeComponent]
})
class InitBadgeWithDotComponent {
    @ViewChild(IgxBadgeComponent, { static: true }) public badge: IgxBadgeComponent;
}

@Component({
    template: `<igx-badge type="success" shape="square" [dot]="true" aria-label="Live status"></igx-badge>`,
    imports: [IgxBadgeComponent]
})
class InitBadgeWithStaticAriaLabelComponent {
    @ViewChild(IgxBadgeComponent, { static: true }) public badge: IgxBadgeComponent;
}

@Component({
    template: `<igx-badge [role]="role" [label]="label"></igx-badge>`,
    imports: [IgxBadgeComponent]
})
class InitBadgeWithBoundRoleAndLabelComponent {
    @ViewChild(IgxBadgeComponent, { static: true }) public badge: IgxBadgeComponent;
    public role = 'note';
    public label = 'Live status';
}

@Component({
    template: `<igx-badge [aria-label]="label"></igx-badge>`,
    imports: [IgxBadgeComponent]
})
class InitBadgeWithBoundAriaLabelComponent {
    @ViewChild(IgxBadgeComponent, { static: true }) public badge: IgxBadgeComponent;
    public label: string | null = 'Live status';
}
