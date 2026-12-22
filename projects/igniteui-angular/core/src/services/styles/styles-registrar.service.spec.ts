import { Component, ElementRef, inject, OnDestroy, ViewEncapsulation } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PlatformUtil } from '../../core/utils';
import { IgxStylesRegistrar } from './styles-registrar.service';

let instances: ElementRef<HTMLElement>[] = [];
let destroyed = 0;

@Component({
    selector: 'igx-retain-test',
    template: '',
    styles: ['.igx-retain-test { color: red; }'],
    encapsulation: ViewEncapsulation.None
})
class RetainTestComponent implements OnDestroy {
    constructor() {
        instances.push(inject(ElementRef));
    }

    public ngOnDestroy(): void {
        destroyed++;
    }
}

@Component({
    selector: 'igx-plain-test',
    template: '',
    styles: ['.igx-plain-test { color: blue; }'],
    encapsulation: ViewEncapsulation.None
})
class PlainTestComponent { }

// Compiled styles are reformatted, so match on the class name.
const hasStyle = (className: string) =>
    Array.from(document.head.querySelectorAll('style')).some(style => style.textContent?.includes(className));

describe('IgxStylesRegistrar', () => {
    describe('register', () => {
        let initialSheets: CSSStyleSheet[];

        beforeEach(() => {
            initialSheets = [...document.adoptedStyleSheets];
        });

        afterEach(() => {
            document.adoptedStyleSheets = initialSheets;
            document.head.querySelectorAll('style[data-registrar-test]').forEach(style => style.remove());
        });

        it('should adopt a stylesheet once per id', () => {
            const registrar = TestBed.inject(IgxStylesRegistrar);
            const id = Symbol('once');

            registrar.register(id, '.igx-register-once { color: red; }');
            registrar.register(id, '.igx-register-once { color: red; }');

            const added = document.adoptedStyleSheets.slice(initialSheets.length);
            expect(added.length).toBe(1);
            expect(added[0].cssRules[0].cssText).toContain('.igx-register-once');
        });

        it('should adopt a separate stylesheet for each id', () => {
            const registrar = TestBed.inject(IgxStylesRegistrar);

            registrar.register(Symbol('first'), '.igx-register-first { color: red; }');
            registrar.register(Symbol('second'), '.igx-register-second { color: red; }');

            expect(document.adoptedStyleSheets.length - initialSheets.length).toBe(2);
        });

        it('should register an id once per document across injectors', () => {
            const id = Symbol('per-document');

            TestBed.inject(IgxStylesRegistrar).register(id, '.igx-register-doc { color: red; }');
            TestBed.resetTestingModule();
            TestBed.inject(IgxStylesRegistrar).register(id, '.igx-register-doc { color: red; }');

            expect(document.adoptedStyleSheets.length - initialSheets.length).toBe(1);
        });

        it('should append a style element outside the browser', () => {
            TestBed.configureTestingModule({
                providers: [{ provide: PlatformUtil, useValue: { isBrowser: false } }]
            });

            TestBed.inject(IgxStylesRegistrar).register(Symbol('server'), '.igx-register-server { color: red; }');

            const style = Array.from(document.head.querySelectorAll('style'))
                .find(s => s.textContent?.includes('.igx-register-server'));
            style?.setAttribute('data-registrar-test', '');
            expect(style).toBeDefined();
            expect(document.adoptedStyleSheets.length).toBe(initialSheets.length);
        });

        describe('with a host', () => {
            let container: HTMLElement;

            beforeEach(() => {
                container = document.createElement('div');
                document.body.appendChild(container);
            });

            afterEach(() => {
                container.remove();
            });

            const hostInShadowRoot = () => {
                const root = container.attachShadow({ mode: 'open' });
                const host = document.createElement('div');
                root.appendChild(host);
                return { root, host };
            };

            it('should adopt the stylesheet into the shadow root of the host and into the document', () => {
                const { root, host } = hostInShadowRoot();

                TestBed.inject(IgxStylesRegistrar).register(Symbol('shadow'), '.igx-register-shadow { color: red; }', host);

                const added = document.adoptedStyleSheets.slice(initialSheets.length);
                expect(added.length).toBe(1);
                expect(root.adoptedStyleSheets).toEqual([added[0]]);
            });

            it('should adopt the stylesheet into a shadow root once per id', () => {
                const { root, host } = hostInShadowRoot();
                const sibling = document.createElement('div');
                root.appendChild(sibling);
                const registrar = TestBed.inject(IgxStylesRegistrar);
                const id = Symbol('shadow-once');

                registrar.register(id, '.igx-register-shadow-once { color: red; }', host);
                registrar.register(id, '.igx-register-shadow-once { color: red; }', sibling);

                expect(root.adoptedStyleSheets.length).toBe(1);
            });

            it('should adopt an already registered stylesheet into a new shadow root', () => {
                const registrar = TestBed.inject(IgxStylesRegistrar);
                const id = Symbol('shadow-later');
                registrar.register(id, '.igx-register-shadow-later { color: red; }');
                const { root, host } = hostInShadowRoot();

                registrar.register(id, '.igx-register-shadow-later { color: red; }', host);

                const added = document.adoptedStyleSheets.slice(initialSheets.length);
                expect(added.length).toBe(1);
                expect(root.adoptedStyleSheets).toEqual([added[0]]);
            });

            it('should keep the stylesheets that the shadow root already has', () => {
                const { root, host } = hostInShadowRoot();
                const own = new CSSStyleSheet();
                root.adoptedStyleSheets = [own];

                TestBed.inject(IgxStylesRegistrar).register(Symbol('shadow-keep'), '.igx-register-shadow-keep { color: red; }', host);

                expect(root.adoptedStyleSheets.length).toBe(2);
                expect(root.adoptedStyleSheets[0]).toBe(own);
            });

            it('should adopt the stylesheet into the document only for a host in the document', () => {
                const host = document.createElement('div');
                container.appendChild(host);

                TestBed.inject(IgxStylesRegistrar).register(Symbol('light'), '.igx-register-light { color: red; }', host);

                expect(document.adoptedStyleSheets.length - initialSheets.length).toBe(1);
            });

            it('should adopt the stylesheet into the document only for a host that is not connected', () => {
                const host = document.createElement('div');

                TestBed.inject(IgxStylesRegistrar).register(Symbol('detached'), '.igx-register-detached { color: red; }', host);

                expect(document.adoptedStyleSheets.length - initialSheets.length).toBe(1);
            });

            it('should append a style element to the document only outside the browser', () => {
                TestBed.configureTestingModule({
                    providers: [{ provide: PlatformUtil, useValue: { isBrowser: false } }]
                });
                const { root, host } = hostInShadowRoot();

                TestBed.inject(IgxStylesRegistrar).register(Symbol('server-shadow'), '.igx-register-server-shadow { color: red; }', host);

                const style = Array.from(document.head.querySelectorAll('style'))
                    .find(s => s.textContent?.includes('.igx-register-server-shadow'));
                style?.setAttribute('data-registrar-test', '');
                expect(style).toBeDefined();
                expect(root.adoptedStyleSheets.length).toBe(0);
                expect(root.querySelector('style')).toBeNull();
            });

            it('should not look up the root of the host outside the browser', () => {
                TestBed.configureTestingModule({
                    providers: [{ provide: PlatformUtil, useValue: { isBrowser: false } }]
                });
                // The DOM of the server does not implement getRootNode.
                const host = {} as Node;

                expect(() => TestBed.inject(IgxStylesRegistrar)
                    .register(Symbol('server-host'), '.igx-register-server-host { color: red; }', host)).not.toThrow();

                Array.from(document.head.querySelectorAll('style'))
                    .find(s => s.textContent?.includes('.igx-register-server-host'))
                    ?.setAttribute('data-registrar-test', '');
            });
        });
    });

    describe('retain', () => {
        // Angular tears down the previous test's app after afterEach hooks run.
        beforeEach(() => {
            instances = [];
            destroyed = 0;
        });

        it('should keep a component\'s styles after its last instance is destroyed', () => {
            TestBed.inject(IgxStylesRegistrar).retain(RetainTestComponent);

            const fixture = TestBed.createComponent(RetainTestComponent);
            fixture.destroy();

            expect(hasStyle('igx-retain-test')).toBe(true);
        });

        it('should not keep the styles of components that are not retained', () => {
            const fixture = TestBed.createComponent(PlainTestComponent);
            expect(hasStyle('igx-plain-test')).toBe(true);

            fixture.destroy();

            expect(hasStyle('igx-plain-test')).toBe(false);
        });

        it('should create a single detached instance per component', () => {
            const registrar = TestBed.inject(IgxStylesRegistrar);

            registrar.retain(RetainTestComponent);
            registrar.retain(RetainTestComponent, RetainTestComponent);

            expect(instances.length).toBe(1);
            expect(instances[0].nativeElement.isConnected).toBe(false);
        });

        it('should destroy the retained instances when the application is destroyed', () => {
            TestBed.inject(IgxStylesRegistrar).retain(RetainTestComponent);
            expect(destroyed).toBe(0);

            TestBed.resetTestingModule();

            expect(destroyed).toBe(1);
            expect(hasStyle('igx-retain-test')).toBe(false);
        });
    });
});
