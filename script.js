const defaultConfig = {
  siteTitle: 'Mon site configurable',
    siteTagline: 'Bienvenue sur mon site dynamique.',
      heroHeading: 'Titre de la page',
        heroText: 'Ici, vous pouvez afficher un message personnalisé qui change selon la configuration.',
          siteContact: 'contact@monsite.com',
            themeColor: '#4a90e2',
              pages: [
                  {
                        slug: 'a-propos',
                              title: 'À propos',
                                    content: '<p>Cette page est gérée par le CRM et présentée automatiquement sur le site.</p>',
                                        },
                                            {
                                                  slug: 'services',
                                                        title: 'Services',
                                                              content: '<p>Ajoutez des pages personnalisées depuis le CRM pour décrire votre offre.</p>',
                                                                  },
                                                                    ],
                                                                    };
                                                                    
const apiUrl = '/api/config';
const authUrl = '/api/auth';
const loginUrl = '/api/login';
const logoutUrl = '/api/logout';
const resetUrl = '/api/reset';

let pageConfig = null;
let currentEditedSlug = null;
let pages = [];

function sanitizeSlug(value) {
  return value
      .trim()
          .toLowerCase()
              .replace(/\s+/g, '-')
                  .replace(/[^a-z0-9-_]/g, '');
                  }
                  
function getLocalConfig() {
  const stored = window.localStorage.getItem('siteConfig');
    if (!stored) return null;
      try {
          return { ...defaultConfig, ...JSON.parse(stored) };
            } catch (error) {
                console.warn('Impossible de lire la configuration locale.', error);
                    return null;
                      }
                      }
                      
async function getServerConfig() {
  try {
      const response = await fetch(apiUrl, { cache: 'no-store' });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
              return await response.json();
                } catch (error) {
                    console.warn('Impossible de récupérer la configuration du serveur.', error);
                        return null;
                          }
                          }
                          
async function getAuthStatus() {
  try {
      const response = await fetch(authUrl, { cache: 'no-store' });
          if (!response.ok) return false;
              const data = await response.json();
                  return data.authenticated === true;
                    } catch (error) {
                        console.warn('Impossible de vérifier l’authentification.', error);
                            return false;
                              }
                              }
                              
async function login(username, password) {
  try {
      const response = await fetch(loginUrl, {
            method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ username, password }),
                            });
                                return response.ok;
                                  } catch (error) {
                                      console.warn('Impossible de se connecter au serveur.', error);
                                          return false;
                                            }
                                            }
                                            
async function logout() {
  try {
      await fetch(logoutUrl, { method: 'POST' });
        } catch (error) {
            console.warn('Impossible de se déconnecter proprement.', error);
              }
              }
              
function applyConfig(config) {
  document.documentElement.style.setProperty('--primary', config.themeColor);
  
  const mapping = {
      siteTitle: '#site-title',
          siteTagline: '#site-tagline',
              heroHeading: '#hero-heading',
                  heroText: '#hero-text',
                      siteContact: '#site-contact',
                        };
                        
  Object.entries(mapping).forEach(([key, selector]) => {
      const element = document.querySelector(selector);
          if (element) {
                element.textContent = config[key];
                    }
                      });
                      
  const title = document.querySelector('title');
    if (title) {
        title.textContent = config.siteTitle;
          }
          
  const footerYear = document.getElementById('footer-year');
    if (footerYear) {
        footerYear.textContent = new Date().getFullYear();
          }
          
  renderPageLinks(config.pages ; []);
  }
  
function renderPageLinks(pagesData) {
  const container = document.getElementById('page-links');
    if (!container) return;
      container.innerHTML = '';
      
  if (!pagesData || pagesData.length === 0) {
      container.innerHTML = '<p class="muted">Aucune page configurée pour le moment.</p>';
          return;
            }
            
  pagesData.forEach((page) => {
      const card = document.createElement('article');
          card.className = 'page-link-card';
              card.innerHTML = `
                    <span>${page.title}</span>
                          <a href="page.html?slug=${encodeURIComponent(page.slug)}">Voir la page</a>
                              `;
                                  container.appendChild(card);
                                    });
                                    }
                                    
function getQueryParameter(name) {
  const params = new URLSearchParams(window.location.search);
    return params.get(name);
    }
    
function renderPagesList() {
  const pagesList = document.getElementById('pagesList');
    if (!pagesList) return;
      pagesList.innerHTML = '';
      
  if (!pages || pages.length === 0) {
      pagesList.innerHTML = '<p class="muted">Aucune page définie.</p>';
          return;
            }
            
  pages.forEach((page) => {
      const item = document.createElement('div');
          item.className = 'pages-item';
              item.innerHTML = `
                    <div>
                            <strong>${page.title}</strong>
                                    <span>${page.slug}</span>
                                          </div>
                                                <div class="page-item-actions">
                                                        <button type="button" data-slug="${page.slug}" class="btn secondary edit-page">Modifier</button>
                                                                <button type="button" data-slug="${page.slug}" class="btn secondary delete-page">Supprimer</button>
                                                                      </div>
                                                                          `;
                                                                              pagesList.appendChild(item);
                                                                                });
                                                                                
  pagesList.querySelectorAll('.edit-page').forEach((button) => {
      button.addEventListener('click', () => startEditPage(button.dataset.slug));
        });
        
  pagesList.querySelectorAll('.delete-page').forEach((button) => {
      button.addEventListener('click', () => deletePage(button.dataset.slug));
        });
        }
        
function setPageEditor(page) {
  const titleInput = document.getElementById('pageTitle');
  const slugInput = document.getElementById('pageSlug');
  const editor = document.getElementById('pageEditor');
  const editorTitle = document.getElementById('pageEditorTitle');

  if (page) {
    currentEditedSlug = page.slug;
    titleInput.value = page.title;
    slugInput.value = page.slug;
    editor.innerHTML = page.content || '';
    editorTitle.textContent = 'Modifier une page';
  } else {
    currentEditedSlug = null;
    titleInput.value = '';
    slugInput.value = '';
    editor.innerHTML = '';
    editorTitle.textContent = 'Nouvelle page';
  }

  updateWysiwygPlaceholder();
}

function startEditPage(slug) {
  const page = pages.find((item) => item.slug === slug);
  if (!page) return;
  setPageEditor(page);
}

function deletePage(slug) {
  pages = pages.filter((page) => page.slug !== slug);
  renderPagesList();
}

function getPageFromForm() {
  const title = document.getElementById('pageTitle').value.trim();
  const slug = sanitizeSlug(document.getElementById('pageSlug').value || title);
  const content = document.getElementById('pageEditor').innerHTML.trim();
  return { title, slug, content };
}

async function getConfig() {
  if (window.location.protocol.startsWith('http')) {
    const serverConfig = await getServerConfig();
    if (serverConfig) return serverConfig;
  }
  return getLocalConfig() || { ...defaultConfig };
}

async function getConfigForAdmin() {
  if (window.location.protocol.startsWith('http') && (await getAuthStatus())) {
    const serverConfig = await getServerConfig();
    if (serverConfig) return serverConfig;
  }
  return getLocalConfig() || { ...defaultConfig };
}

async function saveConfig(config) {
  let savedOnServer = false;
    if (window.location.protocol.startsWith('http')) {
        try {
              const response = await fetch(apiUrl, {
                      method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify(config),
                                            });
                                                  if (response.ok) {
                                                          savedOnServer = true;
                                                                }
                                                                    } catch (error) {
                                                                          console.warn('Impossible de sauvegarder sur le serveur, utilisation du stockage local.', error);
                                                                              }
                                                                                }
                                                                                
  if (!savedOnServer) {
      window.localStorage.setItem('siteConfig', JSON.stringify(config));
        }
        }
        
async function resetConfig() {
  if (window.location.protocol.startsWith('http')) {
      try {
            const response = await fetch(resetUrl, { method: 'POST' });
                  if (response.ok) return await response.json();
                      } catch (error) {
                            console.warn('Impossible de réinitialiser sur le serveur.', error);
                                }
                                  }
                                    window.localStorage.removeItem('siteConfig');
                                      return { ...defaultConfig };
                                      }
                                      
function downloadConfig(config) {
  const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
        anchor.href = url;
          anchor.download = 'site-config.json';
            document.body.appendChild(anchor);
              anchor.click();
                anchor.remove();
                  URL.revokeObjectURL(url);
                  }
                  
async function importConfigFile(file) {
  try {
      const text = await file.text();
          const imported = JSON.parse(text);
              const merged = {
                    ...defaultConfig,
                          ...imported,
                                pages: Array.isArray(imported.pages) ? imported.pages : defaultConfig.pages,
                                    };
                                        await saveConfig(merged);
                                            pageConfig = merged;
                                                pages = merged.pages;
                                                    populateForm(merged);
                                                        renderPagesList();
                                                            applyConfig(merged);
                                                                alert('Configuration importée avec succès.');
                                                                  } catch (error) {
                                                                      console.warn('Import impossible.', error);
                                                                          alert('Le fichier JSON est invalide.');
                                                                            }
                                                                            }
                                                                            
function populateForm(config) {
  const form = document.getElementById('config-form');
    if (!form) return;
      form.siteTitle.value = config.siteTitle;
        form.siteTagline.value = config.siteTagline;
          form.heroHeading.value = config.heroHeading;
            form.heroText.value = config.heroText;
              form.siteContact.value = config.siteContact;
                form.themeColor.value = config.themeColor;
                }
                
function renderUsersList(users) {
  const usersList = document.getElementById('usersList');
    if (!usersList) return;
      usersList.innerHTML = '';
      
  if (!users || users.length === 0) {
      usersList.innerHTML = '<p class="muted">Aucun utilisateur CRM défini.</p>';
          return;
            }
            
  users.forEach((user) => {
      const item = document.createElement('div');
          item.className = 'pages-item';
              item.innerHTML = `
                    <div>
                            <strong>${user.username}</strong>
                                    <span>${user.role}</span>
                                          </div>
                                                <div class="page-item-actions">
                                                        <button type="button" data-id="${user.id}" class="btn secondary delete-user">Supprimer</button>
                                                              </div>
                                                                  `;
                                                                      usersList.appendChild(item);
                                                                        });
                                                                        
  usersList.querySelectorAll('.delete-user').forEach((button) => {
      button.addEventListener('click', async () => {
            const id = button.dataset.id;
                  if (!confirm('Supprimer cet utilisateur CRM ?')) return;
                        await deleteUser(id);
                              await loadUsers();
                                  });
                                    });
                                    }
                                    
async function loadUsers() {
  try {
      const response = await fetch('/api/users', { cache: 'no-store' });
          if (!response.ok) throw new Error('Erreur utilisateurs');
              const users = await response.json();
                  renderUsersList(users);
                    } catch (error) {
                        console.warn('Impossible de charger les utilisateurs.', error);
                            renderUsersList([]);
                              }
                              }
                              
async function addUser(username, password) {
  const response = await fetch('/api/users', {
      method: 'POST',
          headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ username, password, role: 'admin' }),
                });
                  return response.ok;
                  }
                  
async function deleteUser(id) {
  try {
      const response = await fetch(`/api/users/${encodeURIComponent(id)}`, { method: 'DELETE' });
          return response.ok;
            } catch (error) {
                console.warn('Impossible de supprimer l’utilisateur.', error);
                    return false;
                      }
                      }
                      
function setupWysiwygToolbar() {
  const toolbar = document.querySelector('.wysiwyg-toolbar');
    const editor = document.getElementById('pageEditor');
      if (!toolbar || !editor) return;
      
  toolbar.querySelectorAll('button[data-command]').forEach((button) => {
      button.addEventListener('click', () => {
            const command = button.dataset.command;
      const value = button.dataset.value || null;
      if (command === 'createLink') {
        const url = prompt('Entrez l’URL', 'https://');
        if (url) {
          document.execCommand(command, false, url);
        }
      } else {
        document.execCommand(command, false, value);
      }
      editor.focus();
                                                                                          updateWysiwygPlaceholder();
                                                                                              });
                                                                                                });
                                                                                                }
                                                                                                
function updateWysiwygPlaceholder() {
  const editor = document.getElementById('pageEditor');
    if (!editor) return;
      editor.classList.toggle('empty', !editor.textContent.trim());
      }
      
async function initHomePage() {
  const config = await getConfig();
    applyConfig(config);
    }
    
async function initLoginPage() {
  const authenticated = await getAuthStatus();
    if (authenticated) {
        window.location.href = 'admin.html';
            return;
              }
              
  const form = document.getElementById('login-form');
    if (!form) return;
    
  form.addEventListener('submit', async (event) => {
      event.preventDefault();
          const username = form.username.value.trim();
              const password = form.password.value.trim();
                  const success = await login(username, password);
                      if (success) {
                            window.location.href = 'admin.html';
                                } else {
                                      alert('Identifiants invalides.');
                                          }
                                            });
                                            }
                                            
async function initAdminPage() {
  const authenticated = await getAuthStatus();
  if (!authenticated) {
    window.location.href = 'login.html';
    return;
  }

  const config = await getConfigForAdmin();
  pageConfig = config;
  pages = Array.isArray(config.pages) ? config.pages.slice() : [];

  const form = document.getElementById('config-form');
  const resetButton = document.getElementById('resetConfig');
  const addPage = document.getElementById('addPage');
  const savePage = document.getElementById('savePage');
  const cancelPage = document.getElementById('cancelPage');
  const logoutButton = document.getElementById('logoutBtn');
  const exportButton = document.getElementById('exportConfig');
  const importInput = document.getElementById('importFile');
  const addUserButton = document.getElementById('addUser');

  populateForm(config);
  setPageEditor(null);
  renderPagesList();
  applyConfig(config);
  setupWysiwygToolbar();
  await loadUsers();

  const updatePreview = () => {
    const preview = {
      siteTitle: form.siteTitle.value,
      siteTagline: form.siteTagline.value,
      heroHeading: form.heroHeading.value,
      heroText: form.heroText.value,
      siteContact: form.siteContact.value,
      themeColor: form.themeColor.value,
      pages,
    };
    applyConfig(preview);
  };

  form.addEventListener('input', updatePreview);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const newConfig = {
      siteTitle: form.siteTitle.value,
      siteTagline: form.siteTagline.value,
      heroHeading: form.heroHeading.value,
      heroText: form.heroText.value,
      siteContact: form.siteContact.value,
      themeColor: form.themeColor.value,
      pages,
    };
    await saveConfig(newConfig);
    pageConfig = newConfig;
    alert('Configuration enregistrée.');
  });

  resetButton?.addEventListener('click', async () => {
    const resetData = await resetConfig();
    const finalConfig = resetData ?? defaultConfig;
    pageConfig = finalConfig;
    pages = Array.isArray(finalConfig.pages) ? finalConfig.pages.slice() : [];
    populateForm(finalConfig);
    setPageEditor(null);
    renderPagesList();
    applyConfig(finalConfig);
    alert('Configuration réinitialisée aux valeurs par défaut.');
  });

  addPage?.addEventListener('click', () => setPageEditor(null));

  savePage?.addEventListener('click', async () => {
    const pageData = getPageFromForm();
    if (!pageData.title || !pageData.slug || !pageData.content) {
      alert('Veuillez compléter le titre, le slug et le contenu de la page.');
      return;
    }

    const existingIndex = pages.findIndex((page) => page.slug === currentEditedSlug);
    const duplicateIndex = pages.findIndex((page) => page.slug === pageData.slug && page.slug !== currentEditedSlug);

    if (duplicateIndex !== -1) {
      alert('Ce slug est déjà utilisé par une autre page.');
      return;
    }

    if (existingIndex !== -1) {
      pages[existingIndex] = pageData;
    } else {
      pages.push(pageData);
    }

    if (pageConfig) {
      pageConfig.pages = pages;
    }

    renderPagesList();
    setPageEditor(null);
    updatePreview();
  });

  cancelPage?.addEventListener('click', () => setPageEditor(null));

  logoutButton?.addEventListener('click', async () => {
    await logout();
    window.location.href = 'login.html';
  });

  exportButton?.addEventListener('click', () => {
    const exportData = {
      ...(pageConfig || defaultConfig),
      pages,
    };
    downloadConfig(exportData);
  });

  importInput?.addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    await importConfigFile(file);
    event.target.value = '';
  });

  addUserButton?.addEventListener('click', async () => {
    const username = document.getElementById('newUsername').value.trim();
    const password = document.getElementById('newPassword').value.trim();
    if (!username || !password) {
      alert('Veuillez saisir un nom d’utilisateur et un mot de passe.');
      return;
    }

    const ok = await addUser(username, password);
    if (ok) {
      document.getElementById('newUsername').value = '';
      document.getElementById('newPassword').value = '';
      await loadUsers();
      alert('Utilisateur ajouté avec succès.');
    } else {
      alert('Impossible d’ajouter l’utilisateur.');
    }
  });
}

async function initPageView() {
  const config = await getConfig();
  const slug = getQueryParameter('slug');
  const page = Array.isArray(config.pages)
    ? config.pages.find((item) => item.slug === slug)
    : null;

  const titleField = document.getElementById('page-title');
  const contentField = document.getElementById('page-content');

  if (!titleField || !contentField) return;

  if (!page) {
    titleField.textContent = 'Page introuvable';
    contentField.textContent = 'La page demandée est absente de la configuration.';
    document.title = `Page introuvable — ${config.siteTitle}`;
  } else {
    titleField.textContent = page.title;
    contentField.innerHTML = page.content;
    document.title = `${page.title} — ${config.siteTitle}`;
  }

  renderPageLinks(config.pages || []);
  applyConfig(config);
}

if (document.getElementById('login-form')) {
  initLoginPage();
} else if (document.getElementById('config-form')) {
  initAdminPage();
} else if (document.getElementById('page-title')) {
  initPageView();
} else {
  initHomePage();
}
        