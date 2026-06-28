(function () {
    'use strict';

    Statamic.booting(() => {
        const Fieldtype      = window.__STATAMIC__?.core?.Fieldtype ?? {};
        const Fields         = window.__STATAMIC__?.ui?.PublishFields;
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

                popupMaxWidth() {
                    return { sm: 420, md: 560, lg: 760 }[this.config.popup_width] || 560;
                },
            },

            template: `
                <div style="width:100%">
                    <vizuall-popup :title="config.display" :max-width="popupMaxWidth">
                        <template #trigger="{ toggle, isOpen }">
                            <button type="button"
                                :class="['popup-group-trigger', 'popup-group-trigger--' + buttonVariant, { 'popup-group-trigger--open': isOpen }]"
                                :style="buttonStyle"
                                @click="toggle"
                            >{{ buttonLabel }}</button>
                        </template>

                        <FieldsProvider
                            :fields="config.fields || []"
                            :as-config="false"
                            :read-only="isReadOnly"
                            :field-path-prefix="nestedFieldPathPrefix"
                            :meta-path-prefix="nestedMetaPathPrefix"
                        >
                            <Fields />
                        </FieldsProvider>
                    </vizuall-popup>
                </div>
            `,
        };

        if (!document.getElementById('popup-group-styles')) {
            const s = document.createElement('style');
            s.id = 'popup-group-styles';
            s.textContent = `
                .popup-group-trigger{display:flex;align-items:center;justify-content:center;width:100%;min-height:2.5rem;padding:0 12px;border-radius:6px;border:1px solid;box-shadow:0 1px 3px rgba(0,0,0,.25),inset 0 1px 0 rgba(255,255,255,.15);cursor:pointer;font-size:13px;font-weight:500;white-space:nowrap;line-height:1;}
                .popup-group-trigger--highlight{border-color:var(--color-primary-border,#4f46e5);background:linear-gradient(to bottom,color-mix(in oklch,var(--color-primary,#6366f1) 90%,transparent),var(--color-primary,#6366f1));color:#fff;}
                .popup-group-trigger--highlight:hover,.popup-group-trigger--highlight.popup-group-trigger--open{background:var(--color-primary-hover,#4f46e5);}
                .popup-group-trigger--default{border-color:#3a3a3e;background:#2e2e32;color:#fff;}
                .popup-group-trigger--default:hover,.popup-group-trigger--default.popup-group-trigger--open{background:#3a3a3e;}
                html:not(.dark) .popup-group-trigger--default{border-color:#d4d4d8;background:#e4e4e7;color:rgba(0,0,0,.8);}
                html:not(.dark) .popup-group-trigger--default:hover,html:not(.dark) .popup-group-trigger--default.popup-group-trigger--open{background:#d4d4d8;}
                .popup-group-trigger--color_field:hover,.popup-group-trigger--color_field.popup-group-trigger--open{opacity:.85;}
            `;
            document.head.appendChild(s);
        }

        Statamic.$components.register('popup_group-fieldtype', PopupGroupFieldtype);
    });
})();
