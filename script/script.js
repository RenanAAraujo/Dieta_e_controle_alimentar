
        (() => {
            'use strict';

            const QUICK_FOODS = [
                { name: 'Arroz branco cozido', qty: 100, unit: 'g', kcal: 128, prot: 2.5, carb: 28.1, fat: 0.2 },
                { name: 'Peito de frango grelhado', qty: 100, unit: 'g', kcal: 159, prot: 32.0, carb: 0.0, fat: 2.5 },
                { name: 'Ovo cozido', qty: 1, unit: 'un', kcal: 78, prot: 6.3, carb: 0.6, fat: 5.3 },
                { name: 'Banana prata', qty: 1, unit: 'un', kcal: 89, prot: 1.1, carb: 22.8, fat: 0.3 },
                { name: 'Pão francês', qty: 1, unit: 'un', kcal: 135, prot: 4.0, carb: 28.0, fat: 0.5 },
                { name: 'Aveia em flocos', qty: 30, unit: 'g', kcal: 117, prot: 4.2, carb: 20.0, fat: 2.2 },
                { name: 'Feijão carioca cozido', qty: 100, unit: 'g', kcal: 76, prot: 4.8, carb: 13.6, fat: 0.5 },
                { name: 'Azeite de oliva', qty: 1, unit: 'colher', kcal: 108, prot: 0.0, carb: 0.0, fat: 12.0 },
                { name: 'Iogurte natural desnatado', qty: 170, unit: 'g', kcal: 75, prot: 6.8, carb: 9.5, fat: 0.5 },
                { name: 'Batata doce cozida', qty: 100, unit: 'g', kcal: 77, prot: 0.6, carb: 18.4, fat: 0.1 }
            ];

            const MEAL_CATEGORIES = ['Café da Manhã', 'Almoço', 'Lanche', 'Jantar'];
            const STORAGE_KEY = 'nutriflow_diet_data_v1';
            const THEME_STORAGE_KEY = 'nutriflow_theme_prefs_v1';

            // ----------------------------------------------------------------------
            // UTILITÁRIOS DE DATA
            // ----------------------------------------------------------------------
            const formatLocalISO = (dateObj) => {
                const offset = dateObj.getTimezoneOffset();
                const local = new Date(dateObj.getTime() - (offset * 60 * 1000));
                return local.toISOString().split('T')[0];
            };

            const getTodayStr = () => formatLocalISO(new Date());

            const shiftDateStr = (dateStr, daysDelta) => {
                const [y, m, d] = dateStr.split('-').map(Number);
                const dt = new Date(y, m - 1, d);
                dt.setDate(dt.getDate() + daysDelta);
                return formatLocalISO(dt);
            };

            // ----------------------------------------------------------------------
            // ESTADO DA APLICAÇÃO
            // ----------------------------------------------------------------------
            let state = {
                selectedDate: getTodayStr(),
                activeMealFilter: 'Todas',
                defaultGoal: 2000,
                days: {},
                activePreset: null,
                theme: 'light',
                accent: 'emerald'
            };

            // ----------------------------------------------------------------------
            // TEMA E PREFERÊNCIAS VISUAIS
            // ----------------------------------------------------------------------
            function loadThemePrefs() {
                try {
                    const saved = JSON.parse(localStorage.getItem(THEME_STORAGE_KEY) || 'null');
                    if (saved) {
                        state.theme = saved.theme || 'light';
                        state.accent = saved.accent || 'emerald';
                    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
                        state.theme = 'dark';
                    }
                } catch (e) {
                    console.warn('Falha ao carregar tema:', e);
                }
                applyTheme();
            }

            function saveThemePrefs() {
                try {
                    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify({
                        theme: state.theme,
                        accent: state.accent
                    }));
                } catch (e) {
                    console.warn('Falha ao salvar tema:', e);
                }
            }

            function applyTheme() {
                document.documentElement.setAttribute('data-theme', state.theme);
                document.documentElement.setAttribute('data-accent', state.accent);

                document.querySelectorAll('[data-set-theme]').forEach(btn => {
                    btn.classList.toggle('active', btn.dataset.setTheme === state.theme);
                });

                document.querySelectorAll('[data-set-accent]').forEach(btn => {
                    btn.classList.toggle('active', btn.dataset.setAccent === state.accent);
                });
            }

            // ----------------------------------------------------------------------
            // PERSISTÊNCIA DOS DADOS DA DIETA
            // ----------------------------------------------------------------------
            function loadState() {
                try {
                    const raw = localStorage.getItem(STORAGE_KEY);
                    if (raw) {
                        const parsed = JSON.parse(raw);
                        state.defaultGoal = parsed.defaultGoal || 2000;
                        state.days = parsed.days || {};
                    }
                } catch (err) {
                    console.error('Erro ao carregar dados do localStorage:', err);
                }
                ensureDayExists(state.selectedDate);
            }

            function saveState() {
                try {
                    localStorage.setItem(STORAGE_KEY, JSON.stringify({
                        defaultGoal: state.defaultGoal,
                        days: state.days
                    }));
                } catch (err) {
                    console.error('Erro ao salvar dados:', err);
                    showToast('Erro ao salvar dados localmente.');
                }
            }

            function ensureDayExists(dateStr) {
                if (!state.days[dateStr]) {
                    state.days[dateStr] = {
                        goal: state.defaultGoal,
                        foods: [],
                        notes: []
                    };
                }
            }

            function getCurrentDayData() {
                ensureDayExists(state.selectedDate);
                return state.days[state.selectedDate];
            }

            // ----------------------------------------------------------------------
            // REFERÊNCIAS DO DOM
            // ----------------------------------------------------------------------
            const dom = {
                datePicker: document.getElementById('datePicker'),
                btnToday: document.getElementById('btnToday'),
                btnPrevDay: document.getElementById('btnPrevDay'),
                btnNextDay: document.getElementById('btnNextDay'),
                btnPrint: document.getElementById('btnPrint'),
                btnClearDay: document.getElementById('btnClearDay'),
                displayDateBadge: document.getElementById('displayDateBadge'),
                printDateLabel: document.getElementById('printDateLabel'),

                // Tema
                btnThemeToggle: document.getElementById('btnThemeToggle'),
                themePopover: document.getElementById('themePopover'),

                // Resumo e Metas
                btnEditGoal: document.getElementById('btnEditGoal'),
                goalDisplayWrapper: document.getElementById('goalDisplayWrapper'),
                consumedValueText: document.getElementById('consumedValueText'),
                remainingLabel: document.getElementById('remainingLabel'),
                remainingValueWrapper: document.getElementById('remainingValueWrapper'),
                remainingValueText: document.getElementById('remainingValueText'),
                progressStatusText: document.getElementById('progressStatusText'),
                progressRatioText: document.getElementById('progressRatioText'),
                progressBarFill: document.getElementById('progressBarFill'),
                totalProtText: document.getElementById('totalProtText'),
                totalCarbText: document.getElementById('totalCarbText'),
                totalFatText: document.getElementById('totalFatText'),

                // Formulário e Drawer Mobile
                foodFormSection: document.getElementById('foodFormSection'),
                drawerBackdrop: document.getElementById('drawerBackdrop'),
                drawerHandle: document.getElementById('drawerHandle'),
                btnCloseDrawer: document.getElementById('btnCloseDrawer'),
                btnOpenFoodDrawer: document.getElementById('btnOpenFoodDrawer'),
                quickFoodsContainer: document.getElementById('quickFoodsContainer'),
                formCardTitle: document.getElementById('formCardTitle'),
                btnCancelEditFood: document.getElementById('btnCancelEditFood'),
                foodForm: document.getElementById('foodForm'),
                editingFoodId: document.getElementById('editingFoodId'),
                foodName: document.getElementById('foodName'),
                foodMeal: document.getElementById('foodMeal'),
                foodQty: document.getElementById('foodQty'),
                foodUnit: document.getElementById('foodUnit'),
                foodKcal: document.getElementById('foodKcal'),
                btnToggleMacros: document.getElementById('btnToggleMacros'),
                macroFieldsContainer: document.getElementById('macroFieldsContainer'),
                foodProt: document.getElementById('foodProt'),
                foodCarb: document.getElementById('foodCarb'),
                foodFat: document.getElementById('foodFat'),
                btnSubmitFood: document.getElementById('btnSubmitFood'),

                // Refeições
                mealTabs: document.getElementById('mealTabs'),
                mealsContainer: document.getElementById('mealsContainer'),

                // Anotações
                noteForm: document.getElementById('noteForm'),
                editingNoteId: document.getElementById('editingNoteId'),
                noteContent: document.getElementById('noteContent'),
                noteCategory: document.getElementById('noteCategory'),
                btnCancelEditNote: document.getElementById('btnCancelEditNote'),
                btnSubmitNote: document.getElementById('btnSubmitNote'),
                notesContainer: document.getElementById('notesContainer'),
                mobileNotesBadge: document.getElementById('mobileNotesBadge'),

                // Toast & Modal
                toast: document.getElementById('toast'),
                confirmModal: document.getElementById('confirmModal'),
                modalTitle: document.getElementById('modalTitle'),
                modalDesc: document.getElementById('modalDesc'),
                modalCancelBtn: document.getElementById('modalCancelBtn'),
                modalConfirmBtn: document.getElementById('modalConfirmBtn')
            };

            // ----------------------------------------------------------------------
            // CONTROLE DO DRAWER E NAVEGAÇÃO MOBILE
            // ----------------------------------------------------------------------
            const isMobileViewport = () => window.innerWidth <= 768;

            function openFoodDrawer() {
                if (!isMobileViewport()) return;
                dom.foodFormSection.classList.add('drawer-open');
                dom.drawerBackdrop.classList.add('open');
                dom.btnCloseDrawer.style.display = 'inline-flex';
                document.body.style.overflow = 'hidden';
            }

            function closeFoodDrawer() {
                dom.foodFormSection.classList.remove('drawer-open');
                dom.drawerBackdrop.classList.remove('open');
                dom.btnCloseDrawer.style.display = 'none';
                document.body.style.overflow = '';
            }

            function switchMobileTab(tabName) {
                document.body.setAttribute('data-active-tab', tabName);
                document.querySelectorAll('[data-nav-tab]').forEach(btn => {
                    btn.classList.toggle('active', btn.dataset.navTab === tabName);
                });
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }

            // ----------------------------------------------------------------------
            // TOAST E MODAL
            // ----------------------------------------------------------------------
            let toastTimer = null;
            function showToast(message) {
                dom.toast.textContent = message;
                dom.toast.classList.add('show');
                clearTimeout(toastTimer);
                toastTimer = setTimeout(() => dom.toast.classList.remove('show'), 2600);
            }

            let pendingConfirmCallback = null;
            function openConfirmModal(title, desc, onConfirm) {
                dom.modalTitle.textContent = title;
                dom.modalDesc.textContent = desc;
                pendingConfirmCallback = onConfirm;
                dom.confirmModal.classList.add('open');
            }

            function closeConfirmModal() {
                dom.confirmModal.classList.remove('open');
                pendingConfirmCallback = null;
            }

            function formatFriendlyDate(dateStr) {
                const today = getTodayStr();
                const yesterday = shiftDateStr(today, -1);
                const [y, m, d] = dateStr.split('-');
                const formatted = `${d}/${m}/${y}`;
                if (dateStr === today) return `• Hoje (${formatted})`;
                if (dateStr === yesterday) return `• Ontem (${formatted})`;
                return `• ${formatted}`;
            }

            function generateId() {
                return Date.now().toString(36) + Math.random().toString(36).substring(2, 7);
            }

            function escapeHtml(str) {
                if (str === null || str === undefined) return '';
                return String(str)
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;')
                    .replace(/'/g, '&#039;');
            }

            // ----------------------------------------------------------------------
            // RENDERIZAÇÃO
            // ----------------------------------------------------------------------
            function renderAll() {
                dom.datePicker.value = state.selectedDate;
                const friendlyDate = formatFriendlyDate(state.selectedDate);
                dom.displayDateBadge.textContent = friendlyDate;
                dom.printDateLabel.textContent = `Data do Registro: ${friendlyDate.replace('• ', '')}`;

                renderSummary();
                renderMeals();
                renderNotes();
            }

            function renderSummary() {
                const day = getCurrentDayData();
                const goal = Number(day.goal) || 2000;

                let totalKcal = 0, totalProt = 0, totalCarb = 0, totalFat = 0;

                day.foods.forEach(item => {
                    totalKcal += Number(item.kcal) || 0;
                    totalProt += Number(item.prot) || 0;
                    totalCarb += Number(item.carb) || 0;
                    totalFat += Number(item.fat) || 0;
                });

                totalKcal = Math.round(totalKcal);
                const remaining = goal - totalKcal;
                const pct = goal > 0 ? Math.round((totalKcal / goal) * 100) : 0;

                dom.goalDisplayWrapper.innerHTML = `<span id="goalValueText">${goal}</span> <span class="metric-unit">kcal</span>`;
                dom.consumedValueText.textContent = totalKcal;

                if (remaining >= 0) {
                    dom.remainingLabel.textContent = 'Saldo Restante';
                    dom.remainingValueWrapper.style.color = 'var(--text-primary)';
                    dom.remainingValueText.textContent = remaining;
                } else {
                    dom.remainingLabel.textContent = 'Excedido em';
                    dom.remainingValueWrapper.style.color = 'var(--danger)';
                    dom.remainingValueText.textContent = Math.abs(remaining);
                }

                dom.progressBarFill.style.width = `${Math.min(pct, 100)}%`;
                dom.progressBarFill.classList.remove('warning', 'danger');

                if (pct > 100) {
                    dom.progressBarFill.classList.add('danger');
                    dom.progressStatusText.textContent = `${pct}% da meta (Limite ultrapassado)`;
                    dom.progressStatusText.style.color = 'var(--danger)';
                } else if (pct >= 85) {
                    dom.progressBarFill.classList.add('warning');
                    dom.progressStatusText.textContent = `${pct}% da meta atingida (Quase lá!)`;
                    dom.progressStatusText.style.color = 'var(--warning-text)';
                } else {
                    dom.progressStatusText.textContent = `${pct}% da meta atingida`;
                    dom.progressStatusText.style.color = 'var(--text-secondary)';
                }

                dom.progressRatioText.textContent = `${totalKcal} / ${goal} kcal`;
                dom.totalProtText.textContent = `${totalProt.toFixed(1).replace(/\.0$/, '')}g`;
                dom.totalCarbText.textContent = `${totalCarb.toFixed(1).replace(/\.0$/, '')}g`;
                dom.totalFatText.textContent = `${totalFat.toFixed(1).replace(/\.0$/, '')}g`;
            }

            function renderMeals() {
                const day = getCurrentDayData();
                const filter = state.activeMealFilter;
                const categoriesToRender = filter === 'Todas' ? MEAL_CATEGORIES : [filter];

                dom.mealsContainer.innerHTML = '';

                categoriesToRender.forEach(mealName => {
                    const items = day.foods.filter(f => f.meal === mealName);
                    const subtotalKcal = Math.round(items.reduce((acc, item) => acc + (Number(item.kcal) || 0), 0));

                    const groupEl = document.createElement('div');
                    groupEl.className = 'meal-group';

                    let itemsHtml = '';
                    if (items.length === 0) {
                        itemsHtml = `<div class="empty-state">Nenhum alimento registrado em ${mealName}.</div>`;
                    } else {
                        itemsHtml = `<ul class="food-items">` + items.map(item => {
                            const hasMacros = (item.prot > 0 || item.carb > 0 || item.fat > 0);
                            const macrosTag = hasMacros 
                                ? `<span>• P: ${item.prot || 0}g | C: ${item.carb || 0}g | G: ${item.fat || 0}g</span>` 
                                : '';
                            return `
                                <li class="food-item">
                                    <div class="food-item-info">
                                        <span class="food-item-name">${escapeHtml(item.name)}</span>
                                        <div class="food-item-meta">
                                            <span>${item.qty} ${escapeHtml(item.unit)}</span>
                                            ${macrosTag}
                                        </div>
                                    </div>
                                    <div class="food-item-right">
                                        <span class="food-item-kcal">${Math.round(item.kcal)} kcal</span>
                                        <div class="food-item-actions no-print">
                                            <button type="button" class="btn-icon" onclick="window.nutriApp.editFood('${item.id}')" title="Editar item" aria-label="Editar">
                                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                                    <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
                                                </svg>
                                            </button>
                                            <button type="button" class="btn-icon delete" onclick="window.nutriApp.deleteFood('${item.id}')" title="Excluir item" aria-label="Excluir">
                                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                                    <path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
                                                </svg>
                                            </button>
                                        </div>
                                    </div>
                                </li>
                            `;
                        }).join('') + `</ul>`;
                    }

                    groupEl.innerHTML = `
                        <div class="meal-group-header">
                            <span class="meal-group-title">${getMealIcon(mealName)} ${mealName}</span>
                            <span class="meal-subtotal">${subtotalKcal} kcal</span>
                        </div>
                        ${itemsHtml}
                    `;
                    dom.mealsContainer.appendChild(groupEl);
                });
            }

            function getMealIcon(meal) {
                return { 'Café da Manhã': '☕', 'Almoço': '🥗', 'Lanche': '🍎', 'Jantar': '🍲' }[meal] || '🍽️';
            }

            function renderNotes() {
                const day = getCurrentDayData();
                dom.notesContainer.innerHTML = '';

                if (dom.mobileNotesBadge) {
                    dom.mobileNotesBadge.textContent = day.notes.length;
                    dom.mobileNotesBadge.style.display = day.notes.length > 0 ? 'inline-block' : 'none';
                }

                if (day.notes.length === 0) {
                    dom.notesContainer.innerHTML = `
                        <div class="empty-state" style="background: var(--bg-subtle); border-radius: var(--radius-sm); border: 1px dashed var(--border-color);">
                            Nenhuma anotação para este dia.<br>Use o campo acima para registrar hidratação, saciedade ou observações.
                        </div>
                    `;
                    return;
                }

                [...day.notes].reverse().forEach(note => {
                    const noteEl = document.createElement('div');
                    noteEl.className = 'note-card';
                    noteEl.innerHTML = `
                        <div class="note-card-header">
                            <span class="note-badge">${escapeHtml(note.category)}</span>
                            <span class="note-time">${escapeHtml(note.time)}</span>
                        </div>
                        <div class="note-text">${escapeHtml(note.text)}</div>
                        <div class="note-actions no-print">
                            <button type="button" class="btn-icon" onclick="window.nutriApp.editNote('${note.id}')" title="Editar anotação">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
                                </svg>
                            </button>
                            <button type="button" class="btn-icon delete" onclick="window.nutriApp.deleteNote('${note.id}')" title="Excluir anotação">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
                                </svg>
                            </button>
                        </div>
                    `;
                    dom.notesContainer.appendChild(noteEl);
                });
            }

            function renderQuickFoods() {
                dom.quickFoodsContainer.innerHTML = QUICK_FOODS.map((item, idx) => `
                    <button type="button" class="food-chip" data-index="${idx}">
                        + ${escapeHtml(item.name)} <span>(${item.kcal} kcal)</span>
                    </button>
                `).join('');
            }

            // ----------------------------------------------------------------------
            // EVENTOS
            // ----------------------------------------------------------------------
            function bindEvents() {
                // Popover de Temas
                dom.btnThemeToggle.addEventListener('click', (e) => {
                    e.stopPropagation();
                    dom.themePopover.classList.toggle('open');
                });

                document.addEventListener('click', (e) => {
                    if (!dom.themePopover.contains(e.target) && e.target !== dom.btnThemeToggle) {
                        dom.themePopover.classList.remove('open');
                    }
                });

                document.querySelectorAll('[data-set-theme]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        state.theme = btn.dataset.setTheme;
                        applyTheme();
                        saveThemePrefs();
                    });
                });

                document.querySelectorAll('[data-set-accent]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        state.accent = btn.dataset.setAccent;
                        applyTheme();
                        saveThemePrefs();
                    });
                });

                // Navegação de Datas
                dom.datePicker.addEventListener('change', (e) => {
                    if (e.target.value) {
                        state.selectedDate = e.target.value;
                        resetFoodForm();
                        resetNoteForm();
                        renderAll();
                    }
                });

                dom.btnPrevDay.addEventListener('click', () => {
                    state.selectedDate = shiftDateStr(state.selectedDate, -1);
                    resetFoodForm();
                    resetNoteForm();
                    renderAll();
                });

                dom.btnNextDay.addEventListener('click', () => {
                    state.selectedDate = shiftDateStr(state.selectedDate, 1);
                    resetFoodForm();
                    resetNoteForm();
                    renderAll();
                });

                dom.btnToday.addEventListener('click', () => {
                    state.selectedDate = getTodayStr();
                    resetFoodForm();
                    resetNoteForm();
                    renderAll();
                });

                // Exportar e Limpar Dia
                dom.btnPrint.addEventListener('click', () => window.print());

                dom.btnClearDay.addEventListener('click', () => {
                    openConfirmModal(
                        'Limpar registros do dia?',
                        'Todos os alimentos e anotações registrados nesta data serão removidos permanentemente.',
                        () => {
                            const day = getCurrentDayData();
                            day.foods = [];
                            day.notes = [];
                            saveState();
                            resetFoodForm();
                            resetNoteForm();
                            renderAll();
                            showToast('Registros do dia limpos.');
                        }
                    );
                });

                // Edição da Meta Diária
                dom.btnEditGoal.addEventListener('click', () => {
                    const day = getCurrentDayData();
                    dom.goalDisplayWrapper.innerHTML = `
                        <input type="number" id="inlineGoalInput" class="goal-input-inline" value="${day.goal}" min="300" max="15000" step="50">
                        <span class="metric-unit">kcal</span>
                    `;
                    const input = document.getElementById('inlineGoalInput');
                    input.focus();
                    input.select();

                    const commitGoal = () => {
                        const newVal = parseInt(input.value, 10);
                        if (!isNaN(newVal) && newVal >= 300) {
                            day.goal = newVal;
                            state.defaultGoal = newVal;
                            saveState();
                            showToast(`Meta atualizada para ${newVal} kcal!`);
                        }
                        renderSummary();
                    };

                    input.addEventListener('blur', commitGoal);
                    input.addEventListener('keydown', (e) => {
                        if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
                        else if (e.key === 'Escape') { renderSummary(); }
                    });
                });

                // Chips Rápidos e Cálculo Proporcional
                dom.quickFoodsContainer.addEventListener('click', (e) => {
                    const chip = e.target.closest('.food-chip');
                    if (!chip) return;
                    const preset = QUICK_FOODS[Number(chip.dataset.index)];
                    if (!preset) return;

                    state.activePreset = { ...preset };
                    dom.foodName.value = preset.name;
                    dom.foodQty.value = preset.qty;
                    dom.foodUnit.value = preset.unit;
                    dom.foodKcal.value = preset.kcal;
                    dom.foodProt.value = preset.prot;
                    dom.foodCarb.value = preset.carb;
                    dom.foodFat.value = preset.fat;

                    dom.macroFieldsContainer.classList.add('open');
                    dom.foodQty.focus();
                    dom.foodQty.select();
                    showToast(`"${preset.name}" preenchido.`);
                });

                dom.foodQty.addEventListener('input', () => {
                    if (!state.activePreset) return;
                    const newQty = parseFloat(dom.foodQty.value);
                    if (isNaN(newQty) || newQty <= 0) return;
                    const ratio = newQty / state.activePreset.qty;
                    dom.foodKcal.value = Math.round(state.activePreset.kcal * ratio);
                    dom.foodProt.value = (state.activePreset.prot * ratio).toFixed(1);
                    dom.foodCarb.value = (state.activePreset.carb * ratio).toFixed(1);
                    dom.foodFat.value = (state.activePreset.fat * ratio).toFixed(1);
                });

                dom.foodName.addEventListener('input', () => { state.activePreset = null; });
                dom.foodKcal.addEventListener('input', () => { state.activePreset = null; });

                dom.btnToggleMacros.addEventListener('click', () => {
                    dom.macroFieldsContainer.classList.toggle('open');
                });

                // Submit Formulário de Alimentos
                dom.foodForm.addEventListener('submit', (e) => {
                    e.preventDefault();
                    const name = dom.foodName.value.trim();
                    const meal = dom.foodMeal.value;
                    const qty = parseFloat(dom.foodQty.value) || 1;
                    const unit = dom.foodUnit.value;
                    const kcal = parseFloat(dom.foodKcal.value) || 0;
                    const prot = parseFloat(dom.foodProt.value) || 0;
                    const carb = parseFloat(dom.foodCarb.value) || 0;
                    const fat = parseFloat(dom.foodFat.value) || 0;

                    if (!name) return;

                    const day = getCurrentDayData();
                    const editId = dom.editingFoodId.value;

                    if (editId) {
                        const index = day.foods.findIndex(f => f.id === editId);
                        if (index !== -1) {
                            day.foods[index] = { id: editId, name, meal, qty, unit, kcal, prot, carb, fat };
                            showToast('Alimento atualizado!');
                        }
                    } else {
                        day.foods.push({ id: generateId(), name, meal, qty, unit, kcal, prot, carb, fat });
                        showToast(`+${Math.round(kcal)} kcal adicionadas em ${meal}!`);
                    }

                    saveState();
                    resetFoodForm();
                    closeFoodDrawer();
                    renderAll();

                    if (isMobileViewport()) {
                        switchMobileTab('meals');
                    }
                });

                dom.btnCancelEditFood.addEventListener('click', () => {
                    resetFoodForm();
                    closeFoodDrawer();
                });

                // Filtro de Refeições
                dom.mealTabs.addEventListener('click', (e) => {
                    const tab = e.target.closest('.meal-tab');
                    if (!tab) return;
                    document.querySelectorAll('.meal-tab').forEach(t => t.classList.remove('active'));
                    tab.classList.add('active');
                    state.activeMealFilter = tab.dataset.filter;
                    renderMeals();
                });

                // Submit Anotações
                dom.noteForm.addEventListener('submit', (e) => {
                    e.preventDefault();
                    const text = dom.noteContent.value.trim();
                    const category = dom.noteCategory.value;
                    if (!text) return;

                    const day = getCurrentDayData();
                    const editId = dom.editingNoteId.value;

                    if (editId) {
                        const note = day.notes.find(n => n.id === editId);
                        if (note) {
                            note.text = text;
                            note.category = category;
                            showToast('Anotação atualizada!');
                        }
                    } else {
                        const timeStr = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                        day.notes.push({ id: generateId(), text, category, time: timeStr });
                        showToast('Anotação salva!');
                    }

                    saveState();
                    resetNoteForm();
                    renderNotes();
                });

                dom.btnCancelEditNote.addEventListener('click', resetNoteForm);

                // Modal
                dom.modalCancelBtn.addEventListener('click', closeConfirmModal);
                dom.confirmModal.addEventListener('click', (e) => {
                    if (e.target === dom.confirmModal) closeConfirmModal();
                });
                dom.modalConfirmBtn.addEventListener('click', () => {
                    if (typeof pendingConfirmCallback === 'function') pendingConfirmCallback();
                    closeConfirmModal();
                });

                // Controles Mobile Bottom Nav e Drawer
                document.querySelectorAll('[data-nav-tab]').forEach(btn => {
                    btn.addEventListener('click', () => switchMobileTab(btn.dataset.navTab));
                });

                dom.btnOpenFoodDrawer.addEventListener('click', () => {
                    resetFoodForm();
                    openFoodDrawer();
                });

                dom.drawerBackdrop.addEventListener('click', closeFoodDrawer);
                dom.drawerHandle.addEventListener('click', closeFoodDrawer);
                dom.btnCloseDrawer.addEventListener('click', closeFoodDrawer);

                window.addEventListener('resize', () => {
                    if (!isMobileViewport()) closeFoodDrawer();
                });
            }

            // ----------------------------------------------------------------------
            // FUNÇÕES DE FORMULÁRIO E AÇÕES GLOBAIS
            // ----------------------------------------------------------------------
            function resetFoodForm() {
                state.activePreset = null;
                dom.editingFoodId.value = '';
                dom.foodForm.reset();
                dom.foodQty.value = '100';
                dom.foodUnit.value = 'g';
                dom.formCardTitle.innerHTML = `
                    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/>
                    </svg>
                    Registrar Alimento
                `;
                dom.btnSubmitFood.innerHTML = `
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M5 12h14"/><path d="M12 5v14"/>
                    </svg>
                    <span>Adicionar à Dieta</span>
                `;
                dom.btnCancelEditFood.style.display = 'none';
            }

            function resetNoteForm() {
                dom.editingNoteId.value = '';
                dom.noteContent.value = '';
                dom.noteCategory.value = 'Diário';
                dom.btnSubmitNote.textContent = 'Salvar Nota';
                dom.btnCancelEditNote.style.display = 'none';
            }

            window.nutriApp = {
                editFood(id) {
                    const day = getCurrentDayData();
                    const item = day.foods.find(f => f.id === id);
                    if (!item) return;

                    state.activePreset = null;
                    dom.editingFoodId.value = item.id;
                    dom.foodName.value = item.name;
                    dom.foodMeal.value = item.meal;
                    dom.foodQty.value = item.qty;
                    dom.foodUnit.value = item.unit;
                    dom.foodKcal.value = item.kcal;
                    dom.foodProt.value = item.prot || '';
                    dom.foodCarb.value = item.carb || '';
                    dom.foodFat.value = item.fat || '';

                    if (item.prot || item.carb || item.fat) {
                        dom.macroFieldsContainer.classList.add('open');
                    }

                    dom.formCardTitle.textContent = 'Editar Alimento';
                    dom.btnSubmitFood.textContent = 'Salvar Alterações';
                    dom.btnCancelEditFood.style.display = 'inline-flex';

                    if (isMobileViewport()) {
                        openFoodDrawer();
                    } else {
                        dom.foodName.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        dom.foodName.focus();
                    }
                },

                deleteFood(id) {
                    const day = getCurrentDayData();
                    day.foods = day.foods.filter(f => f.id !== id);
                    if (dom.editingFoodId.value === id) resetFoodForm();
                    saveState();
                    renderAll();
                    showToast('Alimento removido.');
                },

                editNote(id) {
                    const day = getCurrentDayData();
                    const note = day.notes.find(n => n.id === id);
                    if (!note) return;

                    dom.editingNoteId.value = note.id;
                    dom.noteContent.value = note.text;
                    dom.noteCategory.value = note.category;
                    dom.btnSubmitNote.textContent = 'Atualizar Nota';
                    dom.btnCancelEditNote.style.display = 'inline-flex';
                    dom.noteContent.focus();
                },

                deleteNote(id) {
                    const day = getCurrentDayData();
                    day.notes = day.notes.filter(n => n.id !== id);
                    if (dom.editingNoteId.value === id) resetNoteForm();
                    saveState();
                    renderNotes();
                    showToast('Anotação excluída.');
                }
            };

            function init() {
                loadThemePrefs();
                loadState();
                renderQuickFoods();
                bindEvents();
                renderAll();
            }

            init();
        })();