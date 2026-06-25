(function () {
    'use strict';

    Statamic.booting(() => {
        const Fieldtype = window.__STATAMIC__?.core?.Fieldtype ?? {};
        const Fields = window.__STATAMIC__?.ui?.PublishFields;
        const FieldsProvider = window.__STATAMIC__?.ui?.PublishFieldsProvider;

        const PopupGroupFieldtype = {
            name: 'popup_group-fieldtype',

            components: { Fields, FieldsProvider },

            mixins: [Fieldtype],

            provide() {
                const group = {};
                Object.defineProperties(group, {
                    config:          { get: () => this.config },
                    isReadOnly:      { get: () => this.isReadOnly },
                    handle:          { get: () => this.handle },
                    fieldPathPrefix: { get: () => this.fieldPathPrefix || this.handle },
                    fullScreenMode:  { get: () => false },
                    toggleFullScreen:{ get: () => () => {} },
                });
                return { group };
            },

            data() {
                return { isOpen: false, popupStyle: {} };
            },

            computed: {
                buttonLabel() {
                    return this.config.button_label || 'Show options';
                },

                buttonVariant() {
                    return this.config.button_style || 'highlight';
                },

                buttonStyle() {
                    if (this.buttonVariant !== 'color_field') return {};
                    const firstField = (this.config.fields || [])[0];
                    if (!firstField) return {};
                    const color = this.value?.[firstField.handle];
                    if (!color) return {};

                    // Resolve CSS variables by measuring a temporary element
                    const tmp = document.createElement('div');
                    tmp.style.cssText = `position:absolute;visibility:hidden;background:${color};`;
                    document.body.appendChild(tmp);
                    const bg = getComputedStyle(tmp).backgroundColor;
                    document.body.removeChild(tmp);

                    const [r, g, b, a = 1] = (bg.match(/[\d.]+/g) || []).map(Number);
                    let textColor = '#ffffff';
                    if (a !== 0 && ![r, g, b].some(Number.isNaN)) {
                        const brightness = (r * 299 + g * 587 + b * 114) / 1000;
                        textColor = brightness > 128 ? 'rgba(0,0,0,0.8)' : '#ffffff';
                    }

                    return {
                        background: color,
                        borderColor: `color-mix(in oklch, ${color} 80%, black)`,
                        color: textColor,
                    };
                },

                nestedFieldPathPrefix() {
                    return this.fieldPathPrefix
                        ? `${this.fieldPathPrefix}.${this.handle}`
                        : this.handle;
                },

                nestedMetaPathPrefix() {
                    return this.metaPathPrefix
                        ? `${this.metaPathPrefix}.${this.handle}`
                        : this.handle;
                },
            },

            methods: {
                togglePopup() { this.isOpen ? this.closePopup() : this.openPopup(); },

                openPopup() {
                    this.isOpen = true;
                    // Mark body so CSS can elevate Reka popovers (color picker) above our popup
                    document.body.classList.add('popup-group-open');
                    this.$nextTick(() => {
                        this.computePosition();
                        setTimeout(() => {
                            this.computePosition();
                            this.bindEvents();
                        }, 100);
                    });
                },

                closePopup() {
                    this.isOpen = false;
                    document.body.classList.remove('popup-group-open');
                    this.unbindEvents();
                },

                computePosition() {
                    const trigger = this.$refs.trigger;
                    const popup = this.$refs.popup;
                    if (!trigger || !popup) return;

                    const rect = trigger.getBoundingClientRect();
                    const popupH = popup.offsetHeight;
                    const popupW = popup.offsetWidth;

                    let top = rect.bottom + 6;
                    if (top + popupH > window.innerHeight - 12) top = Math.max(8, rect.top - popupH - 6);

                    let left = rect.left;
                    if (left + popupW > window.innerWidth - 12) left = Math.max(8, window.innerWidth - popupW - 12);

                    // z-index:3 keeps us above .portal-targets (z-index:2) so the popup is
                    // visible in Live Preview. Reka UI popovers (color picker) get z-index:4
                    // via the body.popup-group-open CSS rule, so they still appear on top.
                    this.popupStyle = { position: 'fixed', zIndex: 3, top: `${top}px`, left: `${left}px` };
                },

                bindEvents() {
                    this._onOutsideClick = (e) => {
                        if (this.$refs.popup?.contains(e.target)) return;
                        if (this.$refs.trigger?.contains(e.target)) return;
                        // Don't close while a Reka UI sub-popover is open (e.g. color picker)
                        if (document.querySelector('[data-reka-popper-content-wrapper]')) return;
                        this.closePopup();
                    };
                    this._onEscape = (e) => { if (e.key === 'Escape') this.closePopup(); };
                    // Only close when a scrollable ANCESTOR of the trigger scrolls
                    this._onScroll = (e) => {
                        const trigger = this.$refs.trigger;
                        if (trigger && e.target?.contains?.(trigger)) {
                            this.closePopup();
                        }
                    };

                    document.addEventListener('mousedown', this._onOutsideClick);
                    document.addEventListener('keydown',   this._onEscape);
                    window.addEventListener('scroll',      this._onScroll, true);
                },

                unbindEvents() {
                    if (this._onOutsideClick) document.removeEventListener('mousedown', this._onOutsideClick);
                    if (this._onEscape)       document.removeEventListener('keydown',   this._onEscape);
                    if (this._onScroll)       window.removeEventListener('scroll',      this._onScroll, true);
                },
            },

            beforeUnmount() {
                document.body.classList.remove('popup-group-open');
                this.unbindEvents();
            },

            template: `
                <div ref="wrapper" style="width:100%">
                    <button ref="trigger" type="button"
                        :class="['popup-group-trigger', 'popup-group-trigger--' + buttonVariant, { 'popup-group-trigger--open': isOpen }]"
                        :style="buttonStyle"
                        @click="togglePopup"
                    >{{ buttonLabel }}</button>

                    <teleport to="body">
                        <div v-if="isOpen" ref="popup" class="popup-group-popup" :style="popupStyle">
                            <div class="popup-group-header">
                                <span class="popup-group-title">{{ config.display }}</span>
                                <button type="button" class="popup-group-close" @click="closePopup">✕</button>
                            </div>
                            <div class="popup-group-body">
                                <FieldsProvider
                                    :fields="config.fields || []"
                                    :as-config="false"
                                    :read-only="isReadOnly"
                                    :field-path-prefix="nestedFieldPathPrefix"
                                    :meta-path-prefix="nestedMetaPathPrefix"
                                >
                                    <Fields />
                                </FieldsProvider>
                            </div>
                        </div>
                    </teleport>
                </div>
            `,
        };

        if (!document.getElementById('popup-group-styles')) {
            const s = document.createElement('style');
            s.id = 'popup-group-styles';
            s.textContent = `
                /* Base button */
                .popup-group-trigger{display:flex;align-items:center;justify-content:center;width:100%;min-height:2.5rem;padding:0 12px;border-radius:6px;border:1px solid;box-shadow:0 1px 3px rgba(0,0,0,.25),inset 0 1px 0 rgba(255,255,255,.15);cursor:pointer;font-size:13px;font-weight:500;white-space:nowrap;line-height:1;}

                /* Highlight (default) — indigo */
                .popup-group-trigger--highlight{border-color:var(--color-primary-border,#4f46e5);background:linear-gradient(to bottom,color-mix(in oklch,var(--color-primary,#6366f1) 90%,transparent),var(--color-primary,#6366f1));color:#fff;}
                .popup-group-trigger--highlight:hover,.popup-group-trigger--highlight.popup-group-trigger--open{background:var(--color-primary-hover,#4f46e5);}

                /* Default — dark mode */
                .popup-group-trigger--default{border-color:#3a3a3e;background:#2e2e32;color:#fff;}
                .popup-group-trigger--default:hover,.popup-group-trigger--default.popup-group-trigger--open{background:#3a3a3e;}

                /* Default — light mode */
                html:not(.dark) .popup-group-trigger--default{border-color:#d4d4d8;background:#e4e4e7;color:rgba(0,0,0,.8);}
                html:not(.dark) .popup-group-trigger--default:hover,html:not(.dark) .popup-group-trigger--default.popup-group-trigger--open{background:#d4d4d8;}

                /* Color field — inline style handles color, just dim on hover/open */
                .popup-group-trigger--color_field:hover,.popup-group-trigger--color_field.popup-group-trigger--open{opacity:.85;}

                /* Popup — light mode */
                .popup-group-popup{background:#fff;border:1px solid #e5e7eb;border-radius:8px;box-shadow:0 8px 32px rgba(0,0,0,.15);min-width:300px;max-width:500px;overflow:hidden;}
                .popup-group-header{display:flex;align-items:center;justify-content:space-between;padding:10px 14px 8px;border-bottom:1px solid rgba(0,0,0,.07);}
                .popup-group-title{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:rgba(0,0,0,.4);}
                .popup-group-close{width:20px;height:20px;display:flex;align-items:center;justify-content:center;border-radius:3px;background:transparent;border:none;cursor:pointer;color:rgba(0,0,0,.35);font-size:12px;}
                .popup-group-close:hover{background:rgba(0,0,0,.08);color:rgba(0,0,0,.7);}
                .popup-group-body{padding:14px;max-height:60vh;overflow-y:auto;}

                /* Popup — dark mode */
                html.dark .popup-group-popup{background:#2d2d2d;border-color:#3a3a3a;box-shadow:0 8px 32px rgba(0,0,0,.55);}
                html.dark .popup-group-header{border-bottom-color:rgba(255,255,255,.07);}
                html.dark .popup-group-title{color:rgba(255,255,255,.45);}
                html.dark .popup-group-close{color:rgba(255,255,255,.35);}
                html.dark .popup-group-close:hover{background:rgba(255,255,255,.08);color:rgba(255,255,255,.7);}

                body.popup-group-open [data-reka-popper-content-wrapper]{z-index:4!important;}
            `;
            document.head.appendChild(s);
        }

        Statamic.$components.register('popup_group-fieldtype', PopupGroupFieldtype);
    });
})();
