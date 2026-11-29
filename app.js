'use strict';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = { view: 'home', repo: null, tab: 'code', branch: 'main', branches: [], path: '', blob: null, commit: null, item: null, prTab: 'conv', filter: 'open', gkind: 'issues', q: '', user: { name: 'user', email: '' }, raw: false, hist: null, meta: {}, dash: null };
const A = {};
const J = (a, b) => (a ? a + '/' + b : b);
const LABELS = { bug: '#d73a4a', documentation: '#0075ca', enhancement: '#a2eeef', question: '#d876e3', 'good first issue': '#7057ff', 'help wanted': '#008672' };
const KIND = { issues: 'Issue', prs: 'Pull request' };

/* ---------- Icons (Octicons, MIT) ---------- */
const P = {
  'three-bars': 'M1 2.75A.75.75 0 0 1 1.75 2h12.5a.75.75 0 0 1 0 1.5H1.75A.75.75 0 0 1 1 2.75Zm0 5A.75.75 0 0 1 1.75 7h12.5a.75.75 0 0 1 0 1.5H1.75A.75.75 0 0 1 1 7.75ZM1.75 12h12.5a.75.75 0 0 1 0 1.5H1.75a.75.75 0 0 1 0-1.5Z',
  search: 'M10.68 11.74a6 6 0 0 1-7.922-8.982 6 6 0 0 1 8.982 7.922l3.04 3.04a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215ZM11.5 7a4.499 4.499 0 1 0-8.997 0A4.499 4.499 0 0 0 11.5 7Z',
  plus: 'M7.75 2a.75.75 0 0 1 .75.75V7h4.25a.75.75 0 0 1 0 1.5H8.5v4.25a.75.75 0 0 1-1.5 0V8.5H2.75a.75.75 0 0 1 0-1.5H7V2.75A.75.75 0 0 1 7.75 2Z',
  'triangle-down': 'm4.427 7.427 3.396 3.396a.25.25 0 0 0 .354 0l3.396-3.396A.25.25 0 0 0 11.396 7H4.604a.25.25 0 0 0-.177.427Z',
  'issue-opened': 'M8 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Z',
  'issue-closed': 'M11.28 6.78a.75.75 0 0 0-1.06-1.06L7.25 8.69 5.78 7.22a.75.75 0 0 0-1.06 1.06l2 2a.75.75 0 0 0 1.06 0l3.5-3.5ZM16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0Zm-1.5 0a6.5 6.5 0 1 0-13 0 6.5 6.5 0 0 0 13 0Z',
  'git-pull-request': 'M1.5 3.25a2.25 2.25 0 1 1 3 2.122v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.25 2.25 0 0 1 1.5 3.25Zm5.677-.177L9.573.677A.25.25 0 0 1 10 .854V2.5h1A2.5 2.5 0 0 1 13.5 5v5.628a2.251 2.251 0 1 1-1.5 0V5a1 1 0 0 0-1-1h-1v1.646a.25.25 0 0 1-.427.177L7.177 3.427a.25.25 0 0 1 0-.354ZM3.75 2.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm0 9.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm8.25.75a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Z',
  'git-merge': 'M5.45 5.154A4.25 4.25 0 0 0 9.25 7.5h1.378a2.251 2.251 0 1 1 0 1.5H9.25A5.734 5.734 0 0 1 5 7.123v3.505a2.25 2.25 0 1 1-1.5 0V5.372a2.25 2.25 0 1 1 1.95-.218ZM4.25 13.5a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm8.5-4.5a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM5 3.25a.75.75 0 1 0 0 .005V3.25Z',
  repo: 'M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.714 1.7.75.75 0 1 1-1.072 1.05A2.495 2.495 0 0 1 2 11.5Zm10.5-1h-8a1 1 0 0 0-1 1v6.708A2.486 2.486 0 0 1 4.5 9h8ZM5 12.25a.25.25 0 0 1 .25-.25h3.5a.25.25 0 0 1 .25.25v3.25a.25.25 0 0 1-.4.2l-1.45-1.087a.249.249 0 0 0-.3 0L5.4 15.7a.25.25 0 0 1-.4-.2Z',
  code: 'm11.28 3.22 4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.749.749 0 0 1-1.275-.326.749.749 0 0 1 .215-.734L13.94 8l-3.72-3.72a.749.749 0 0 1 .326-1.275.749.749 0 0 1 .734.215Zm-6.56 0a.751.751 0 0 1 1.042.018.751.751 0 0 1 .018 1.042L2.06 8l3.72 3.72a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L.47 8.53a.75.75 0 0 1 0-1.06Z',
  'git-branch': 'M9.5 3.25a2.25 2.25 0 1 1 3 2.122V6A2.5 2.5 0 0 1 10 8.5H6a1 1 0 0 0-1 1v1.128a2.251 2.251 0 1 1-1.5 0V5.372a2.25 2.25 0 1 1 1.5 0v1.836A2.493 2.493 0 0 1 6 7h4a1 1 0 0 0 1-1v-.628A2.25 2.25 0 0 1 9.5 3.25Zm-6 0a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Zm8.25-.75a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5ZM4.25 12a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Z',
  tag: 'M1 7.775V2.75C1 1.784 1.784 1 2.75 1h5.025c.464 0 .91.184 1.238.513l6.25 6.25a1.75 1.75 0 0 1 0 2.474l-5.026 5.026a1.75 1.75 0 0 1-2.474 0l-6.25-6.25A1.752 1.752 0 0 1 1 7.775Zm1.5 0c0 .066.026.13.073.177l6.25 6.25a.25.25 0 0 0 .354 0l5.025-5.025a.25.25 0 0 0 0-.354l-6.25-6.25a.25.25 0 0 0-.177-.073H2.75a.25.25 0 0 0-.25.25ZM6 5a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z',
  star: 'M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Zm0 2.445L6.615 5.5a.75.75 0 0 1-.564.41l-3.097.45 2.24 2.184a.75.75 0 0 1 .216.664l-.528 3.084 2.769-1.456a.75.75 0 0 1 .698 0l2.77 1.456-.53-3.084a.75.75 0 0 1 .216-.664l2.24-2.183-3.096-.45a.75.75 0 0 1-.564-.41L8 2.694Z',
  'star-fill': 'M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z',
  eye: 'M8 2c1.981 0 3.671.992 4.933 2.078 1.27 1.091 2.187 2.345 2.637 3.023a1.62 1.62 0 0 1 0 1.798c-.45.678-1.367 1.932-2.637 3.023C11.67 13.008 9.981 14 8 14c-1.981 0-3.671-.992-4.933-2.078C1.797 10.83.88 9.576.43 8.898a1.62 1.62 0 0 1 0-1.798c.45-.677 1.367-1.931 2.637-3.022C4.33 2.992 6.019 2 8 2ZM1.679 7.932a.12.12 0 0 0 0 .136c.411.622 1.241 1.75 2.366 2.717C5.176 11.758 6.527 12.5 8 12.5c1.473 0 2.825-.742 3.955-1.715 1.124-.967 1.954-2.096 2.366-2.717a.12.12 0 0 0 0-.136c-.412-.621-1.242-1.75-2.366-2.717C10.824 4.242 9.473 3.5 8 3.5c-1.473 0-2.825.742-3.955 1.715-1.124.967-1.954 2.096-2.366 2.717ZM8 10a2 2 0 1 1-.001-3.999A2 2 0 0 1 8 10Z',
  'repo-forked': 'M5 5.372v.878c0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75v-.878a2.25 2.25 0 1 1 1.5 0v.878a2.25 2.25 0 0 1-2.25 2.25h-1.5v2.128a2.251 2.251 0 1 1-1.5 0V8.5h-1.5A2.25 2.25 0 0 1 3.5 6.25v-.878a2.25 2.25 0 1 1 1.5 0ZM5 3.25a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Zm6.75.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm-3 8.75a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Z',
  history: 'm.427 1.927 1.215 1.215a8.002 8.002 0 1 1-1.6 5.685.75.75 0 1 1 1.493-.154 6.5 6.5 0 1 0 1.18-4.458l1.358 1.358A.25.25 0 0 1 3.896 6H.25A.25.25 0 0 1 0 5.75V2.104a.25.25 0 0 1 .427-.177ZM7.75 4a.75.75 0 0 1 .75.75v2.992l2.028.812a.75.75 0 0 1-.557 1.392l-2.5-1A.751.751 0 0 1 7 8.25v-3.5A.75.75 0 0 1 7.75 4Z',
  pin: 'm11.294.984 3.722 3.722a1.75 1.75 0 0 1-.504 2.826l-1.327.613a3.089 3.089 0 0 0-1.707 2.084l-.584 2.454c-.317 1.332-1.972 1.8-2.94.832L5.75 11.311 1.78 15.28a.749.749 0 1 1-1.06-1.06l3.969-3.97-2.204-2.204c-.968-.968-.5-2.623.832-2.94l2.454-.584a3.08 3.08 0 0 0 2.084-1.707l.613-1.327a1.75 1.75 0 0 1 2.826-.504ZM6.283 9.723l2.732 2.731a.25.25 0 0 0 .42-.119l.584-2.454a4.586 4.586 0 0 1 2.537-3.098l1.328-.613a.25.25 0 0 0 .072-.404l-3.722-3.722a.25.25 0 0 0-.404.072l-.613 1.328a4.584 4.584 0 0 1-3.098 2.537l-2.454.584a.25.25 0 0 0-.119.42l2.731 2.732Z',
  'pin-fill': 'M11.265.984a1.75 1.75 0 0 0-2.826.504l-.613 1.327a3.08 3.08 0 0 1-2.084 1.707l-2.454.584c-1.332.317-1.8 1.972-.832 2.94L4.66 10.25.69 14.22a.75.75 0 1 0 1.061 1.06l3.97-3.97 2.204 2.205c.968.968 2.623.5 2.94-.832l.584-2.454a3.08 3.08 0 0 1 1.707-2.084l1.327-.613a1.75 1.75 0 0 0 .504-2.826z',
  gear: 'M8 0a8.2 8.2 0 0 1 .701.031C9.444.095 9.99.645 10.16 1.29l.288 1.107c.018.066.079.158.212.224.231.114.454.243.668.386.123.082.233.09.299.071l1.103-.303c.644-.176 1.392.021 1.82.63.27.385.506.792.704 1.218.315.675.111 1.422-.364 1.891l-.814.806c-.049.048-.098.147-.088.294.016.257.016.515 0 .772-.01.147.038.246.088.294l.814.806c.475.469.679 1.216.364 1.891a7.977 7.977 0 0 1-.704 1.217c-.428.61-1.176.807-1.82.63l-1.102-.302c-.067-.019-.177-.011-.3.071a5.909 5.909 0 0 1-.668.386c-.133.066-.194.158-.211.224l-.29 1.106c-.168.646-.715 1.196-1.458 1.26a8.006 8.006 0 0 1-1.402 0c-.743-.064-1.289-.614-1.458-1.26l-.289-1.106c-.018-.066-.079-.158-.212-.224a5.738 5.738 0 0 1-.668-.386c-.123-.082-.233-.09-.299-.071l-1.103.303c-.644.176-1.392-.021-1.82-.63a8.12 8.12 0 0 1-.704-1.218c-.315-.675-.111-1.422.363-1.891l.815-.806c.05-.048.098-.147.088-.294a6.214 6.214 0 0 1 0-.772c.01-.147-.038-.246-.088-.294l-.815-.806C.635 6.045.431 5.298.746 4.623a7.92 7.92 0 0 1 .704-1.217c.428-.61 1.176-.807 1.82-.63l1.102.302c.067.019.177.011.3-.071.214-.143.437-.272.668-.386.133-.066.194-.158.211-.224l.29-1.106C6.009.645 6.556.095 7.299.03 7.53.01 7.764 0 8 0Zm-.571 1.525c-.036.003-.108.036-.137.146l-.289 1.105c-.147.561-.549.967-.998 1.189-.173.086-.34.183-.5.29-.417.278-.97.423-1.529.27l-1.103-.303c-.109-.03-.175.016-.195.045-.22.312-.412.644-.573.99-.014.031-.021.11.059.19l.815.806c.411.406.562.957.53 1.456a4.709 4.709 0 0 0 0 .582c.032.499-.119 1.05-.53 1.456l-.815.806c-.081.08-.073.159-.059.19.162.346.353.677.573.989.02.03.085.076.195.046l1.102-.303c.56-.153 1.113-.008 1.53.27.161.107.328.204.501.29.447.222.85.629.997 1.189l.289 1.105c.029.109.101.143.137.146a6.6 6.6 0 0 0 1.142 0c.036-.003.108-.036.137-.146l.289-1.105c.147-.561.549-.967.998-1.189.173-.086.34-.183.5-.29.417-.278.97-.423 1.529-.27l1.103.303c.109.029.175-.016.195-.045.22-.313.411-.644.573-.99.014-.031.021-.11-.059-.19l-.815-.806c-.411-.406-.562-.957-.53-1.456a4.709 4.709 0 0 0 0-.582c-.032-.499.119-1.05.53-1.456l.815-.806c.081-.08.073-.159.059-.19a6.464 6.464 0 0 0-.573-.989c-.02-.03-.085-.076-.195-.046l-1.102.303c-.56.153-1.113.008-1.53-.27a4.44 4.44 0 0 0-.501-.29c-.447-.222-.85-.629-.997-1.189l-.289-1.105c-.029-.11-.101-.143-.137-.146a6.6 6.6 0 0 0-1.142 0ZM11 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM9.5 8a1.5 1.5 0 1 0-3.001.001A1.5 1.5 0 0 0 9.5 8Z',
  pencil: 'M11.013 1.427a1.75 1.75 0 0 1 2.474 0l1.086 1.086a1.75 1.75 0 0 1 0 2.474l-8.61 8.61c-.21.21-.47.364-.756.445l-3.251.93a.75.75 0 0 1-.927-.928l.929-3.25c.081-.286.235-.547.445-.758l8.61-8.61Zm.176 4.823L9.75 4.81l-6.286 6.287a.253.253 0 0 0-.064.108l-.558 1.953 1.953-.558a.253.253 0 0 0 .108-.064Zm1.238-3.763a.25.25 0 0 0-.354 0L10.811 3.75l1.439 1.44 1.263-1.263a.25.25 0 0 0 0-.354Z',
  trash: 'M11 1.75V3h2.25a.75.75 0 0 1 0 1.5H2.75a.75.75 0 0 1 0-1.5H5V1.75C5 .784 5.784 0 6.75 0h2.5C10.216 0 11 .784 11 1.75ZM4.496 6.675l.66 6.6a.25.25 0 0 0 .249.225h5.19a.25.25 0 0 0 .249-.225l.66-6.6a.75.75 0 0 1 1.492.149l-.66 6.6A1.748 1.748 0 0 1 10.595 15h-5.19a1.75 1.75 0 0 1-1.741-1.575l-.66-6.6a.75.75 0 1 1 1.492-.15ZM6.5 1.75V3h3V1.75a.25.25 0 0 0-.25-.25h-2.5a.25.25 0 0 0-.25.25Z',
  file: 'M2 1.75C2 .784 2.784 0 3.75 0h6.586c.464 0 .909.184 1.237.513l2.914 2.914c.329.328.513.773.513 1.237v9.586A1.75 1.75 0 0 1 13.25 16h-9.5A1.75 1.75 0 0 1 2 14.25Zm1.75-.25a.25.25 0 0 0-.25.25v12.5c0 .138.112.25.25.25h9.5a.25.25 0 0 0 .25-.25V6h-2.75A1.75 1.75 0 0 1 9 4.25V1.5Zm6.75.062V4.25c0 .138.112.25.25.25h2.688l-.011-.013-2.914-2.914-.013-.011Z',
  dir: 'M1.75 1A1.75 1.75 0 0 0 0 2.75v10.5C0 14.216.784 15 1.75 15h12.5A1.75 1.75 0 0 0 16 13.25v-8.5A1.75 1.75 0 0 0 14.25 3H7.5a.25.25 0 0 1-.2-.1l-.9-1.2C6.07 1.26 5.55 1 5 1H1.75Z',
  book: 'M0 1.75A.75.75 0 0 1 .75 1h4.253c1.227 0 2.317.59 3 1.501A3.743 3.743 0 0 1 11.006 1h4.245a.75.75 0 0 1 .75.75v10.5a.75.75 0 0 1-.75.75h-4.507a2.25 2.25 0 0 0-1.591.659l-.622.621a.75.75 0 0 1-1.06 0l-.622-.621A2.25 2.25 0 0 0 5.258 13H.75a.75.75 0 0 1-.75-.75Zm7.251 10.324.004-5.073-.002-2.253A2.25 2.25 0 0 0 5.003 2.5H1.5v9h3.757a3.75 3.75 0 0 1 1.994.574ZM8.755 4.75l-.004 7.322a3.752 3.752 0 0 1 1.992-.572H14.5v-9h-3.495a2.25 2.25 0 0 0-2.25 2.25Z',
  x: 'M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.749.749 0 0 1 1.275.326.749.749 0 0 1-.215.734L9.06 8l3.22 3.22a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L8 9.06l-3.22 3.22a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06Z',
  check: 'M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z',
  'check-circle': 'M8 16A8 8 0 1 1 8 0a8 8 0 0 1 0 16Zm3.78-9.72a.751.751 0 0 0-.018-1.042.751.751 0 0 0-1.042-.018L6.75 9.19 5.28 7.72a.751.751 0 0 0-1.042.018.751.751 0 0 0-.018 1.042l2 2a.75.75 0 0 0 1.06 0Z',
  copy: 'M0 6.75C0 5.784.784 5 1.75 5h1.5a.75.75 0 0 1 0 1.5h-1.5a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-1.5a.75.75 0 0 1 1.5 0v1.5A1.75 1.75 0 0 1 9.25 16h-7.5A1.75 1.75 0 0 1 0 14.25Zm5-5C5 .784 5.784 0 6.75 0h7.5C15.216 0 16 .784 16 1.75v7.5A1.75 1.75 0 0 1 14.25 11h-7.5A1.75 1.75 0 0 1 5 9.25Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25Z',
  home: 'M6.906.664a1.749 1.749 0 0 1 2.187 0l5.25 4.2c.415.332.657.835.657 1.367v7.019A1.75 1.75 0 0 1 13.25 15h-3.5a.75.75 0 0 1-.75-.75V9H7v5.25a.75.75 0 0 1-.75.75h-3.5A1.75 1.75 0 0 1 1 13.25V6.23c0-.531.242-1.034.657-1.366l5.25-4.2Zm1.25 1.171a.25.25 0 0 0-.312 0l-5.25 4.2a.25.25 0 0 0-.094.196v7.019c0 .138.112.25.25.25H5.5V8.25a.75.75 0 0 1 .75-.75h3.5a.75.75 0 0 1 .75.75v5.25h2.75a.25.25 0 0 0 .25-.25V6.23a.25.25 0 0 0-.094-.195Z',
  pulse: 'M6 2c.306 0 .582.187.696.471L10 10.731l1.304-3.26A.751.751 0 0 1 12 7h3.25a.75.75 0 0 1 0 1.5h-2.742l-1.812 4.528a.751.751 0 0 1-1.392 0L6 4.77 4.696 8.03A.75.75 0 0 1 4 8.5H.75a.75.75 0 0 1 0-1.5h2.742l1.812-4.529A.751.751 0 0 1 6 2Z',
  download: 'M2.75 14A1.75 1.75 0 0 1 1 12.25v-2.5a.75.75 0 0 1 1.5 0v2.5c0 .138.112.25.25.25h10.5a.25.25 0 0 0 .25-.25v-2.5a.75.75 0 0 1 1.5 0v2.5A1.75 1.75 0 0 1 13.25 14ZM7.25 7.689V2a.75.75 0 0 1 1.5 0v5.689l1.97-1.969a.749.749 0 1 1 1.06 1.06l-3.25 3.25a.749.749 0 0 1-1.06 0L4.22 6.78a.749.749 0 1 1 1.06-1.06l1.97 1.969Z',
  contrast: 'M8 1.75a6.25 6.25 0 1 0 0 12.5 6.25 6.25 0 0 0 0-12.5ZM0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8Zm8-6.5v13a6.5 6.5 0 0 0 0-13Z',
};
const ic = (n, s = 16, cls = '') => `<svg class="oc ${cls}" viewBox="0 0 16 16" width="${s}" height="${s}" fill="currentColor" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const LOGO = '<svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="currentColor"/><path d="M16 6.5 23.5 16 16 25.5 8.5 16Z" fill="var(--bg)"/></svg>';

/* ---------- Helpers ---------- */
async function call(ch, ...a) {
  const r = await window.api(ch, ...a);
  if (!r.ok) throw new Error(r.error);
  return r.data;
}
function toast(msg, err) {
  const t = document.createElement('div');
  t.className = 'toast' + (err ? ' err' : '');
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}
async function safe(fn) { try { return await fn(); } catch (e) { toast(e.message, true); } }
function ago(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso)) / 1000);
  if (s < 60) return 'just now';
  for (const [n, v] of [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]]) {
    if (s >= v) { const k = Math.floor(s / v); return `${k} ${n}${k > 1 ? 's' : ''} ago`; }
  }
}
const fmtDate = (d) => new Date(d.replace(' ', 'T')).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
const fmtSize = (b) => (b < 1024 ? b + ' Bytes' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(1) + ' MB');
const initial = (n) => esc((n || '?')[0].toUpperCase());
const hue = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const avatar = (n, sz = 20) => `<span class="av" style="width:${sz}px;height:${sz}px;font-size:${Math.round(sz * 0.5)}px;background:hsl(${hue(n)} 45% 48%)">${initial(n)}</span>`;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function greeting() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }
function page(html, cls) { header(); const m = $('#main'); m.className = cls || ''; m.innerHTML = html; window.scrollTo(0, 0); }

/* ---------- Syntax highlighting (light) ---------- */
const KW = 'abstract|and|as|async|await|break|case|catch|class|const|continue|def|default|del|do|elif|else|enum|except|export|extends|false|final|finally|fn|for|from|func|function|global|if|implements|import|in|interface|is|lambda|let|match|new|nil|None|not|null|or|package|pass|private|protected|public|pub|raise|return|self|static|struct|super|switch|this|throw|true|True|False|try|type|typeof|use|var|void|while|with|yield';
const CM = { c: /\/\*[\s\S]*?\*\/|\/\/[^\n]*/, h: /#[^\n]*/, x: /<!--[\s\S]*?-->/ };
const STR = /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`/;
const NUM = /\b\d[\d._]*\b/;
function hl(code, ext) {
  const kind = /^(html|xml|svg|htm)$/.test(ext) ? 'x' : /^(py|sh|bash|rb|yml|yaml|toml|ps1|r|pl|gitignore|env|ini|cfg|txt)$/.test(ext) ? 'h' : 'c';
  const re = new RegExp(`(${CM[kind].source})|(${STR.source})|(${NUM.source})|(\\b(?:${KW})\\b)`, 'g');
  const out = [''];
  const push = (cls, txt) => txt.split('\n').forEach((part, i) => {
    if (i) out.push('');
    out[out.length - 1] += cls && part ? `<span class="${cls}">${esc(part)}</span>` : esc(part);
  });
  let last = 0, m;
  while ((m = re.exec(code))) {
    if (m.index > last) push('', code.slice(last, m.index));
    push(m[1] !== undefined ? 'tc' : m[2] !== undefined ? 'ts' : m[3] !== undefined ? 'tn' : 'tk', m[0]);
    last = re.lastIndex;
  }
  push('', code.slice(last));
  return out;
}

/* ---------- Markdown ---------- */
function md(src) {
  const blocks = [];
  src = String(src || '').replace(/\r/g, '').replace(/```[^\n]*\n([\s\S]*?)```/g, (_, c) => {
    blocks.push(`<pre class="code">${esc(c.replace(/\n$/, ''))}</pre>`);
    return `\u0000B${blocks.length - 1}\u0000`;
  });
  const inline = (t) => esc(t)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '[image: $1]')
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a class="link" data-act="ext" data-arg="$2">$1</a>');
  const out = []; let para = [], list = null, tbl = [];
  const fp = () => { if (para.length) { out.push('<p>' + inline(para.join(' ')) + '</p>'); para = []; } };
  const fl = () => { if (list) { out.push(`<${list.t}>${list.items.map((i) => '<li>' + inline(i) + '</li>').join('')}</${list.t}>`); list = null; } };
  const ft = () => {
    if (!tbl.length) return;
    const cells = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
    const rows = tbl.filter((r) => !/^\s*\|?[\s:|-]+\|?\s*$/.test(r) || !/-/.test(r));
    const [h, ...b] = rows;
    out.push(`<table><thead><tr>${cells(h).map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${b.map((r) => `<tr>${cells(r).map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
    tbl = [];
  };
  for (const l of src.split('\n')) {
    let m;
    if (/^\s*\|.*\|\s*$/.test(l)) { fp(); fl(); tbl.push(l); continue; }
    ft();
    if ((m = l.match(/^\u0000B(\d+)\u0000$/))) { fp(); fl(); out.push(blocks[m[1]]); }
    else if ((m = l.match(/^(#{1,6})\s+(.*)$/))) { fp(); fl(); out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`); }
    else if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) { fp(); fl(); out.push('<hr>'); }
    else if ((m = l.match(/^\s*[-*+]\s+(.*)$/))) { fp(); if (!list || list.t !== 'ul') { fl(); list = { t: 'ul', items: [] }; } list.items.push(m[1]); }
    else if ((m = l.match(/^\s*\d+\.\s+(.*)$/))) { fp(); if (!list || list.t !== 'ol') { fl(); list = { t: 'ol', items: [] }; } list.items.push(m[1]); }
    else if ((m = l.match(/^>\s?(.*)$/))) { fp(); fl(); out.push(`<blockquote>${inline(m[1])}</blockquote>`); }
    else if (!l.trim()) { fp(); fl(); }
    else { fl(); para.push(l.trim()); }
  }
  fp(); fl(); ft();
  return out.join('\n');
}

/* ---------- Diff ---------- */
function diffView(t) {
  if (!t || !t.trim()) return '<div class="box"><div class="muted pad center">No differences</div></div>';
  const parts = t.split(/^(?=diff --git )/m);
  const head = parts[0].startsWith('diff --git') ? '' : parts.shift();
  const files = parts.map((p) => {
    const m = p.match(/^diff --git a\/(.*?) b\/(.*)/);
    const lines = p.split('\n');
    const at = lines.findIndex((l) => l.startsWith('@@'));
    const body = at >= 0 ? lines.slice(at) : lines.slice(1).filter((l) => /^Binary|^new file|^deleted file|^rename/.test(l));
    let add = 0, del = 0;
    const html = body.map((l) => {
      let c = '';
      if (l.startsWith('+')) { c = 'add'; add++; } else if (l.startsWith('-')) { c = 'del'; del++; } else if (l.startsWith('@@')) c = 'hunk';
      return `<span class="${c}">${esc(l)}</span>`;
    }).join('\n');
    return `<div class="box"><div class="boxhead"><b class="ellip">${esc(m ? m[2] : 'file')}</b><span class="grow"></span><span class="addn">+${add}</span><span class="deln">−${del}</span></div><pre class="code diff">${html}</pre></div>`;
  }).join('');
  return (head ? `<div class="box"><pre class="code">${esc(head.trim())}</pre></div>` : '') + files;
}

function chips(arr) {
  return (arr || []).map((l) => {
    const c = LABELS[l.toLowerCase()] || '#6e7781';
    const n = parseInt(c.slice(1), 16), lum = ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000;
    return `<span class="chip" style="background:${c};color:${lum > 150 ? '#000' : '#fff'}">${esc(l)}</span>`;
  }).join('');
}

/* ---------- Modal ---------- */
function modal(title, fields, okText = 'OK') {
  return new Promise((resolve) => {
    const o = document.createElement('div');
    o.className = 'overlay';
    const inputs = fields.map((f, i) => {
      let el;
      if (f.type === 'textarea') el = `<textarea id="mf${i}" rows="${f.rows || 6}">${esc(f.value || '')}</textarea>`;
      else if (f.type === 'select') el = `<select class="sel full" id="mf${i}">${f.options.map((x) => `<option ${x === f.value ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`;
      else el = `<input class="in" id="mf${i}" value="${esc(f.value || '')}" placeholder="${esc(f.placeholder || '')}">`;
      return `<label>${esc(f.label)}</label>${el}`;
    }).join('');
    o.innerHTML = `<div class="modal"><h3>${esc(title)}</h3>${inputs}<div class="row"><button class="btn" id="mc">Cancel</button><button class="btn green" id="mo">${esc(okText)}</button></div></div>`;
    document.body.appendChild(o);
    const first = o.querySelector('input,textarea,select');
    if (first) first.focus();
    const close = (v) => { o.remove(); resolve(v); };
    o.querySelector('#mc').onclick = () => close(null);
    o.querySelector('#mo').onclick = () => close(fields.map((_, i) => o.querySelector('#mf' + i).value));
  });
}

/* ---------- Global events ---------- */
document.addEventListener('click', (e) => {
  const own = e.target.closest('details.dd');
  document.querySelectorAll('details.dd[open]').forEach((d) => { if (d !== own) d.removeAttribute('open'); });
  const t = e.target.closest('[data-act]');
  if (!t) return;
  document.querySelectorAll('details.dd[open]').forEach((d) => d.removeAttribute('open'));
  document.body.classList.remove('side-open');
  const fn = A[t.dataset.act];
  if (fn) safe(() => fn(t.dataset.arg));
});
document.addEventListener('change', (e) => {
  const t = e.target.closest('[data-change]');
  if (t && A[t.dataset.change]) safe(() => A[t.dataset.change](t.value));
});
document.addEventListener('input', (e) => {
  const t = e.target.closest('[data-filter]');
  if (!t) return;
  const q = t.value.toLowerCase();
  document.querySelectorAll(t.dataset.filter + ' > *').forEach((el) => { el.hidden = !!q && !el.textContent.toLowerCase().includes(q); });
});
document.addEventListener('keydown', (e) => {
  const tag = (e.target.tagName || '').toLowerCase();
  if (e.key === 'Escape') {
    const c = document.querySelector('.overlay #mc');
    if (c) c.click(); else document.querySelector('.overlay')?.remove();
    return;
  }
  if (e.key === 'Enter' && e.target.id === 'gs') { e.preventDefault(); safe(() => A.gsearch(e.target.value)); return; }
  if (e.key === 'Enter' && !e.shiftKey && e.target.id === 'ask') { e.preventDefault(); safe(() => A.gsearch(e.target.value)); return; }
  if (['input', 'textarea', 'select'].includes(tag) || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === '/') { e.preventDefault(); $('#gs')?.focus(); }
  else if ((e.key === 't' || e.key === 'T') && S.repo && S.tab === 'code') { e.preventDefault(); safe(A.goFile); }
});

/* ---------- Header, theme, profile ---------- */
function setTheme(t) {
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem('theme', t); } catch {}
}
A.theme = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
A.toggleSide = () => { document.body.classList.toggle('side-open'); };
function crumb() {
  if (S.repo) return `<nav class="crumbs-h"><a class="link" data-act="home">${esc(S.user.name)}</a><span class="muted">/</span><a class="link strong" data-act="cd" data-arg="">${esc(S.repo)}</a></nav>`;
  const t = { home: 'Dashboard', repos: 'Repositories', gitems: S.gkind === 'prs' ? 'Pull requests' : 'Issues', search: 'Search' }[S.view] || '';
  return `<b class="dash-t">${t}</b>`;
}
function header() {
  $('#hdr').innerHTML = `<div class="hl"><button class="ib side-btn" data-act="toggleSide" title="Open menu">${ic('three-bars')}</button><a class="logo" data-act="home" title="Dashboard">${LOGO}</a>${crumb()}</div>
  <div class="hc"><label class="searchbox">${ic('search')}<input id="gs" autocomplete="off" placeholder="Type / to search" value="${esc(S.view === 'search' ? S.q : '')}"><kbd>/</kbd></label></div>
  <div class="hr">
    <details class="dd"><summary class="ib bordered" title="Create new">${ic('plus')}${ic('triangle-down')}</summary><div class="menu r"><a data-act="newRepo">${ic('repo')} New repository</a><a data-act="pickNew" data-arg="issues">${ic('issue-opened')} New issue</a><a data-act="pickNew" data-arg="prs">${ic('git-pull-request')} New pull request</a></div></details>
    <button class="ib bordered" data-act="gitems" data-arg="issues" title="All issues">${ic('issue-opened')}</button>
    <button class="ib bordered" data-act="gitems" data-arg="prs" title="All pull requests">${ic('git-pull-request')}</button>
    <button class="ib bordered" data-act="repos" title="All repositories">${ic('repo')}</button>
    <button class="ib bordered" data-act="theme" title="Dark / Light">${ic('contrast')}</button>
    <details class="dd"><summary class="avsum" title="${esc(S.user.name)}">${avatar(S.user.name, 32)}</summary><div class="menu r"><div class="info">Signed in as <b>${esc(S.user.name)}</b><br>${esc(S.user.email || '')}</div><hr><a data-act="profile">Your profile</a><a data-act="repos">Your repositories</a><a data-act="theme">Switch theme</a></div></details>
  </div>`;
}
A.profile = async () => {
  const m = await modal('Your profile (commits me ye naam use hoga)', [{ label: 'Name', value: S.user.name }, { label: 'Email', value: S.user.email }], 'Save changes');
  if (!m) return;
  await call('settings:set', m[0], m[1]);
  S.user = await call('settings:get');
  await render();
};
A.ext = (u) => call('app:openExternal', u);

/* ---------- Home dashboard ---------- */
const stIcon = (kind, st) => `<span class="ic ${st}">${ic(kind === 'issues' ? (st === 'open' ? 'issue-opened' : 'issue-closed') : st === 'merged' ? 'git-merge' : 'git-pull-request')}</span>`;
async function home() {
  S.repo = null; S.view = 'home';
  const d = (S.dash = await call('dash:data'));
  const top = d.repos.slice().sort((a, b) => (b.pinned - a.pinned) || (b.ts - a.ts)).slice(0, 12);
  const list = (items, kind) => {
    const open = items.filter((i) => i.state === 'open').slice(0, 6);
    return open.map((i) => `<div class="row-i" data-act="gopen" data-arg="${esc(i.repo)}|${kind}|${i.id}">${stIcon(kind, 'open')}<div class="grow"><div class="ellip"><b>${esc(i.title)}</b> ${chips(i.labels)}</div><div class="muted small">${esc(i.repo)} #${i.id} · opened ${ago(i.created)} by ${esc(i.author || S.user.name)}</div></div></div>`).join('')
      || `<div class="muted pad center">No ${kind === 'prs' ? 'pull requests' : 'issues'} found.</div>`;
  };
  page(`<div class="home">
  <aside class="sidenav">
    <ul class="nl"><li class="on" data-act="home">${ic('home')} Home</li><li data-act="repos">${ic('repo')} Repositories</li><li data-act="gitems" data-arg="issues">${ic('issue-opened')} Issues</li><li data-act="gitems" data-arg="prs">${ic('git-pull-request')} Pull requests</li></ul>
    <hr>
    <div class="sec-h"><span>Top repositories</span><button class="ib sm" data-act="newRepo" title="New repository">${ic('plus')}</button></div>
    <input class="in sm" data-filter="#toplist" placeholder="Find a repository…">
    <ul class="nl" id="toplist">${top.map((r) => `<li data-act="open" data-arg="${esc(r.name)}">${avatar(S.user.name, 16)}<span class="ellip">${esc(S.user.name)}/${esc(r.name)}</span></li>`).join('') || '<li class="muted">No repositories yet</li>'}</ul>
  </aside>
  <section class="feed">
    <div class="hello">${avatar(S.user.name, 40)}<h1>${greeting()}, ${esc(S.user.name)}!</h1></div>
    <div class="askbox"><textarea id="ask" rows="2" placeholder="Search repositories, code, issues… then press Enter"></textarea><div class="ask-bar"><span class="muted small">Searches all your local repositories</span><span class="grow"></span><button class="ib" data-act="doAsk" title="Search">${ic('search')}</button></div></div>
    <div class="pills"><button class="pill" data-act="newRepo">${ic('repo')} New repository</button><button class="pill" data-act="pickNew" data-arg="issues">${ic('issue-opened')} Create issue</button><button class="pill" data-act="pickNew" data-arg="prs">${ic('git-pull-request')} Pull request</button><button class="pill" data-act="repos">${ic('code')} Browse code</button></div>
    <div class="card"><div class="card-h"><b>Pull requests</b><span class="grow"></span><a class="link small" data-act="gitems" data-arg="prs">View all</a></div>${list(d.prs, 'prs')}</div>
    <div class="card"><div class="card-h"><b>Issues</b><span class="grow"></span><a class="link small" data-act="gitems" data-arg="issues">View all</a></div>${list(d.issues, 'issues')}</div>
  </section>
  <aside class="rightcol">
    <div class="card"><div class="card-h"><b>Latest activity</b></div>${d.activity.map((a) => `<div class="row-i" data-act="gopen" data-arg="${esc(a.repo)}|commit|${a.hash}"><span class="ic muted">${ic('history')}</span><div class="grow"><div class="ellip">${esc(a.subject)}</div><div class="muted small">${esc(a.repo)} · ${esc(a.author)} · ${esc(a.when)}</div></div></div>`).join('') || '<div class="muted pad center">Abhi koi commit nahi.</div>'}</div>
  </aside></div>`, 'wide');
}
A.home = home;
A.doAsk = () => A.gsearch($('#ask')?.value);

A.newRepo = async () => {
  const m = await modal('Create a new repository', [{ label: 'Repository name', placeholder: 'my-project' }, { label: 'Description (optional)' }], 'Create repository');
  if (!m) return;
  await A.open(await call('repo:create', m[0], m[1]));
};
A.pickNew = async (kind) => {
  const repos = await call('repo:list');
  if (!repos.length) throw new Error('Pehle ek repository banao.');
  const m = await modal('Choose a repository', [{ label: 'Repository', type: 'select', options: repos.map((r) => r.name), value: S.repo }], 'Continue');
  if (!m) return;
  await enter(m[0]); S.tab = kind;
  await render();
  await A.newItem(kind);
};

/* ---------- Repositories / global issues / search pages ---------- */
A.repos = async () => {
  S.view = 'repos'; S.repo = null;
  const repos = (await call('repo:list')).sort((a, b) => (b.pinned - a.pinned) || (b.ts - a.ts));
  page(`<div class="narrow"><div class="toolbar"><h2 class="grow">Repositories <span class="counter">${repos.length}</span></h2><input class="in" style="max-width:320px" data-filter="#rl" placeholder="Find a repository…"><button class="btn green" data-act="newRepo">${ic('repo')} New</button></div>
  <div class="box" id="rl">${repos.map((r) => `<div class="rrow" data-act="open" data-arg="${esc(r.name)}"><div class="grow"><a class="link big">${esc(S.user.name)} / ${esc(r.name)}</a> <span class="label">Local</span>${r.pinned ? ` <span class="muted">${ic('pin-fill', 12)}</span>` : ''}<div class="muted">${esc(r.description || '')}</div><div class="muted small">${r.starred ? ic('star-fill', 12) + ' Starred · ' : ''}${plural(r.commits, 'commit')}${r.updated ? ' · Updated ' + esc(r.updated) : ''}${r.forkedFrom ? ' · forked from ' + esc(r.forkedFrom) : ''}</div></div></div>`).join('') || '<div class="muted pad center">Koi repository nahi mili. "New" dabao.</div>'}</div></div>`);
};
A.gitems = async (kind) => {
  S.view = 'gitems'; S.gkind = kind || S.gkind; S.repo = null; S.filter = 'open';
  S.dash = await call('dash:data');
  renderG();
};
A.gfilter = (f) => { S.filter = f; renderG(); };
function renderG() {
  const all = S.dash[S.gkind];
  const open = all.filter((i) => i.state === 'open'), closed = all.filter((i) => i.state !== 'open');
  const shown = S.filter === 'open' ? open : closed;
  page(`<div class="narrow"><div class="toolbar"><h2 class="grow">${S.gkind === 'prs' ? 'Pull requests' : 'Issues'}</h2><input class="in" style="max-width:320px" data-filter="#glist" placeholder="Filter…"></div>
  <div class="box"><div class="boxhead"><a class="tgl ${S.filter === 'open' ? 'on' : ''}" data-act="gfilter" data-arg="open">${ic('issue-opened')} ${open.length} Open</a><a class="tgl ${S.filter === 'closed' ? 'on' : ''}" data-act="gfilter" data-arg="closed">${ic('check')} ${closed.length} Closed</a></div>
  <div id="glist">${shown.map((i) => `<div class="irow" data-act="gopen" data-arg="${esc(i.repo)}|${S.gkind}|${i.id}">${stIcon(S.gkind, i.state)}<div class="grow"><b>${esc(i.title)}</b> ${chips(i.labels)}<div class="muted small">${esc(i.repo)} #${i.id} · ${i.state === 'open' ? 'opened' : i.state} ${ago(i.created)} by ${esc(i.author || S.user.name)}</div></div></div>`).join('')}</div>
  ${shown.length ? '' : '<div class="muted pad center">Kuch nahi mila.</div>'}</div></div>`);
}
A.gopen = async (arg) => {
  const [repo, kind, id] = arg.split('|');
  await enter(repo);
  if (kind === 'commit') { S.tab = 'commits'; S.commit = id; } else { S.tab = kind; S.item = kind + ':' + id; }
  await render();
};
A.gfile = async (arg) => {
  const [repo, p] = arg.split('|');
  await enter(repo); S.blob = p;
  await render();
};
A.gsearch = async (q) => {
  q = (q || '').trim();
  if (!q) return;
  S.q = q; S.view = 'search'; S.repo = null;
  const r = await call('dash:search', q);
  const grouped = {};
  r.code.forEach((c) => { (grouped[c.repo + '|' + c.path] = grouped[c.repo + '|' + c.path] || []).push(c); });
  page(`<div class="narrow"><h2>Results for “${esc(q)}”</h2>
  <div class="box"><div class="boxhead">${ic('repo')} Repositories <span class="counter">${r.repos.length}</span></div>${r.repos.map((x) => `<div class="rrow" data-act="open" data-arg="${esc(x.name)}"><div><a class="link">${esc(S.user.name)}/${esc(x.name)}</a><div class="muted small">${esc(x.description || '')}</div></div></div>`).join('') || '<div class="muted pad">No repositories</div>'}</div>
  <div class="box"><div class="boxhead">${ic('issue-opened')} Issues &amp; pull requests <span class="counter">${r.items.length}</span></div>${r.items.map((i) => `<div class="irow" data-act="gopen" data-arg="${esc(i.repo)}|${i.kind}|${i.id}">${stIcon(i.kind, i.state)}<div><b>${esc(i.title)}</b><div class="muted small">${esc(i.repo)} #${i.id}</div></div></div>`).join('') || '<div class="muted pad">No matches</div>'}</div>
  <h3>Code <span class="counter">${r.code.length}</span></h3>
  ${Object.entries(grouped).map(([k, rows]) => { const [repo, p] = k.split('|'); return `<div class="box"><div class="boxhead"><a class="link" data-act="gfile" data-arg="${esc(repo)}|${esc(p)}">${esc(repo)}/${esc(p)}</a></div><table class="blob">${rows.map((x) => `<tr><td class="num">${x.line}</td><td class="src">${esc(x.text)}</td></tr>`).join('')}</table></div>`; }).join('') || '<div class="muted">No code matches</div>'}</div>`);
};

/* ---------- Repo shell ---------- */
async function refreshBranches() {
  const b = await call('repo:branches', S.repo);
  S.branches = b.all; S.branch = b.current;
}
async function enter(name) {
  S.repo = name; S.view = 'repo'; S.tab = 'code'; S.path = ''; S.blob = null; S.hist = null; S.commit = null; S.item = null; S.filter = 'open'; S.prTab = 'conv';
  await refreshBranches();
}
A.open = async (name) => { await enter(name); await render(); };

async function render() {
  if (!S.repo) return home();
  const [meta, issues, prs] = await Promise.all([call('repo:meta', S.repo), call('item:list', S.repo, 'issues'), call('item:list', S.repo, 'prs')]);
  S.meta = meta;
  const oi = issues.filter((i) => i.state === 'open').length, op = prs.filter((i) => i.state === 'open').length;
  const tabs = [['code', 'Code', 'code'], ['issues', 'Issues', 'issue-opened', oi], ['prs', 'Pull requests', 'git-pull-request', op], ['releases', 'Releases', 'tag'], ['search', 'Search', 'search'], ['insights', 'Insights', 'pulse'], ['settings', 'Settings', 'gear']];
  const on = (k) => S.tab === k || (k === 'code' && ['commits', 'branches'].includes(S.tab));
  page(`<div class="repo-top">
    <div class="repo-title">${avatar(S.user.name, 24)}<b class="link" data-act="cd" data-arg="">${esc(S.repo)}</b><span class="label">Local</span>${meta.forkedFrom ? `<span class="muted small">forked from ${esc(meta.forkedFrom)}</span>` : ''}</div>
    <div class="repo-actions">
      <button class="btn sm" data-act="toggle" data-arg="pinned">${ic(meta.pinned ? 'pin-fill' : 'pin')} ${meta.pinned ? 'Pinned' : 'Pin'}</button>
      <button class="btn sm" data-act="toggle" data-arg="watching">${ic('eye')} ${meta.watching ? 'Watching' : 'Watch'} <span class="counter">${meta.watching ? 1 : 0}</span></button>
      <button class="btn sm" data-act="fork">${ic('repo-forked')} Fork <span class="counter">${meta.forks || 0}</span></button>
      <button class="btn sm" data-act="toggle" data-arg="starred">${ic(meta.starred ? 'star-fill' : 'star')} ${meta.starred ? 'Starred' : 'Star'} <span class="counter">${meta.starred ? 1 : 0}</span></button>
    </div></div>
    <nav class="utabs">${tabs.map(([k, l, i, c]) => `<a class="utab ${on(k) ? 'on' : ''}" data-act="tab" data-arg="${k}">${ic(i)} ${l}${c ? ` <span class="counter">${c}</span>` : ''}</a>`).join('')}</nav>
    <div id="tab"></div>`, 'repo');
  await ({ code: tabCode, commits: tabCommits, branches: tabBranches, issues: () => tabItems('issues'), prs: () => tabItems('prs'), releases: tabReleases, insights: tabInsights, search: tabSearch, settings: tabSettings })[S.tab]();
}
A.tab = (k) => { S.tab = k; S.hist = null; S.commit = null; S.item = null; S.prTab = 'conv'; S.filter = 'open'; if (k === 'code') { S.blob = null; S.path = ''; } return render(); };
A.toggle = async (k) => { await call('repo:toggle', S.repo, k); await render(); };
A.fork = async () => {
  if (!confirm(`"${S.repo}" ka fork banana hai?`)) return;
  const n = await call('repo:fork', S.repo);
  toast('Fork ban gaya: ' + n);
  await A.open(n);
};

/* ---------- Code tab ---------- */
async function tabCode() {
  if (S.blob) return blobView();
  const [items, sum, langs, tags, cons] = await Promise.all([
    call('repo:tree', S.repo, S.branch, S.path), call('repo:summary', S.repo, S.branch),
    call('repo:languages', S.repo, S.branch), call('repo:tags', S.repo), call('repo:contributors', S.repo, S.branch)]);
  const parts = S.path ? S.path.split('/') : [];
  const crumbs = parts.map((p, i) => `<a class="link" data-act="cd" data-arg="${esc(parts.slice(0, i + 1).join('/'))}">${esc(p)}</a>`).join(' <span class="muted">/</span> ');
  const L = sum.latest;
  let html = `<div class="code-bar">
    <details class="dd"><summary class="btn">${ic('git-branch')} <span class="ellip brname">${esc(S.branch)}</span> ${ic('triangle-down')}</summary>
      <div class="menu wide"><div class="menu-h">Switch branches</div><div class="pad-s"><input class="in sm" data-filter="#brlist" placeholder="Find a branch…"></div>
      <div id="brlist">${S.branches.map((b) => `<a data-act="switchBranch" data-arg="${esc(b)}"><span class="ck">${b === S.branch ? ic('check') : ''}</span>${esc(b)}</a>`).join('')}</div>
      <div class="menu-f"><a data-act="newBranch">${ic('plus')} Create new branch…</a><a data-act="tab" data-arg="branches">View all branches</a></div></div></details>
    <a class="muted-link" data-act="tab" data-arg="branches">${ic('git-branch')} <b>${sum.branches}</b> ${sum.branches === 1 ? 'Branch' : 'Branches'}</a>
    <a class="muted-link" data-act="tab" data-arg="releases">${ic('tag')} <b>${sum.tags}</b> ${sum.tags === 1 ? 'Tag' : 'Tags'}</a>
    <span class="grow"></span>
    <div class="searchfile" data-act="goFile">${ic('search')}<span>Go to file</span><kbd>T</kbd></div>
    <details class="dd"><summary class="btn">Add file ${ic('triangle-down')}</summary><div class="menu r"><a data-act="newFile">${ic('file')} Create new file</a><a data-act="upload" data-arg="files">${ic('download')} Upload files</a><a data-act="upload" data-arg="folder">${ic('dir')} Upload folder</a></div></details>
    <details class="dd"><summary class="btn green">${ic('code')} Code ${ic('triangle-down')}</summary><div class="menu r"><div class="info">Location:<br>${esc(sum.path)}</div><a data-act="openFolder">${ic('dir')} Open folder in Explorer</a><a data-act="zip">${ic('download')} Download ZIP</a></div></details></div>`;
  if (crumbs) html += `<div class="crumbs"><a class="link strong" data-act="cd" data-arg="">${esc(S.repo)}</a> <span class="muted">/</span> ${crumbs}</div>`;
  html += `<div class="layout"><div><div class="box"><div class="lastc">${avatar(L.author, 20)}<b>${esc(L.author)}</b><span class="muted ellip">${esc(L.subject)}</span><span class="grow"></span><span class="ck-ok">${ic('check')}</span><a class="muted-link small" data-act="showCommit" data-arg="${esc(L.hash)}">${esc(L.short)}</a><span class="muted small">· ${esc(L.when)}</span><a class="muted-link strong" data-act="tab" data-arg="commits">${ic('history')} ${plural(sum.commits, 'Commit')}</a></div>
  <table class="ft"><tbody>`;
  if (S.path) html += `<tr data-act="cd" data-arg="${esc(parts.slice(0, -1).join('/'))}"><td class="ico">${ic('dir')}</td><td class="nm">..</td><td></td><td></td></tr>`;
  html += items.map((i) => `<tr data-act="${i.type === 'tree' ? 'cd' : 'viewFile'}" data-arg="${esc(J(S.path, i.name))}"><td class="ico ${i.type === 'tree' ? 'dirc' : ''}">${ic(i.type === 'tree' ? 'dir' : 'file')}</td><td class="nm">${esc(i.name)}</td><td class="msg">${esc(i.msg || '')}</td><td class="when">${esc(i.when || '')}</td></tr>`).join('') || '<tr><td colspan="4" class="muted pad center">Ye folder khali hai</td></tr>';
  html += '</tbody></table></div>';
  const rd = items.find((i) => i.type === 'blob' && /^readme(\.md|\.txt)?$/i.test(i.name));
  if (rd) {
    const f = await call('repo:file', S.repo, S.branch, J(S.path, rd.name));
    if (!f.binary) html += `<div class="box readme"><div class="boxhead">${ic('book')} <span>${esc(rd.name)}</span><span class="grow"></span><button class="ib sm" data-act="editFile" data-arg="${esc(J(S.path, rd.name))}" title="Edit file">${ic('pencil')}</button></div><div class="md">${md(f.content)}</div></div>`;
  }
  html += `</div><aside class="side">
  <div class="side-s"><h3>About <button class="ib sm" data-act="editDesc" title="Edit repository details">${ic('gear')}</button></h3><p>${esc(S.meta.description) || '<span class="muted">No description provided.</span>'}</p>
    <div class="side-l"><a data-act="tab" data-arg="code">${ic('book')} Readme</a><a data-act="tab" data-arg="commits">${ic('pulse')} Activity</a><span>${ic('star')} <b>${S.meta.starred ? 1 : 0}</b> stars</span><span>${ic('eye')} <b>${S.meta.watching ? 1 : 0}</b> watching</span><span>${ic('repo-forked')} <b>${S.meta.forks || 0}</b> forks</span></div></div>
  <div class="side-s"><h3>Releases</h3>${tags.length ? `<a class="link" data-act="tab" data-arg="releases">${ic('tag')} <b>${esc(tags[0].name)}</b></a> <span class="counter">${tags.length}</span><div class="muted small">${esc(tags[0].date)}</div>` : '<span class="muted small">No releases published</span><br><a class="link small" data-act="newRelease">Create a new release</a>'}</div>
  <div class="side-s"><h3>Contributors <span class="counter">${cons.length}</span></h3><div class="cons">${cons.map((c) => `<div>${avatar(c.name, 24)} <b>${esc(c.name)}</b></div>`).join('')}</div></div>
  <div class="side-s"><h3>Languages</h3>${langs.length ? `<div class="langbar">${langs.map((l) => `<span style="background:${l.color};width:${l.pct}%"></span>`).join('')}</div>${langs.map((l) => `<span class="small lang"><span class="dot" style="background:${l.color}"></span><b>${esc(l.name)}</b> <span class="muted">${l.pct.toFixed(1)}%</span></span>`).join('')}` : '<span class="muted small">—</span>'}</div>
  </aside></div>`;
  $('#tab').innerHTML = html;
}
A.cd = (p) => { S.path = p || ''; S.blob = null; S.tab = 'code'; S.hist = null; S.commit = null; S.item = null; return render(); };
A.switchBranch = async (b) => { await call('repo:checkout', S.repo, b); S.branch = b; S.path = ''; S.blob = null; if (S.tab === 'branches') S.tab = 'code'; await render(); };
A.newBranch = async () => {
  const m = await modal('Create a branch', [{ label: `New branch name (from ${S.branch})` }], 'Create branch');
  if (!m) return;
  await call('repo:newBranch', S.repo, m[0].trim(), S.branch);
  await refreshBranches(); S.path = ''; S.blob = null; S.tab = 'code';
  await render();
};
A.openFolder = () => call('repo:openFolder', S.repo);
A.zip = async (ref) => { if (await call('repo:zip', S.repo, ref || S.branch)) toast('ZIP save ho gayi'); };
A.editDesc = async () => {
  const m = await modal('Edit repository details', [{ label: 'Description', value: S.meta.description || '' }], 'Save changes');
  if (!m) return;
  await call('repo:setDesc', S.repo, m[0]);
  await render();
};
A.upload = async (kind) => {
  const m = await modal('Upload', [{ label: 'Commit message', value: 'Add files' }, { label: 'Repo ke andar folder (optional)', value: S.path }], 'Choose files & commit');
  if (!m) return;
  if (await call('repo:upload', S.repo, kind, m[1], m[0])) toast('Upload ho gaya');
  await render();
};
A.newFile = async () => {
  const m = await modal('Create new file', [
    { label: 'Name your file (folder/file.txt)', value: S.path ? S.path + '/' : '' },
    { label: 'Content', type: 'textarea', rows: 12 },
    { label: 'Commit message', value: 'Create new file' }], 'Commit new file');
  if (!m) return;
  await call('repo:write', S.repo, m[0].trim(), m[1], m[2]);
  await render();
};
A.goFile = async () => {
  const files = await call('repo:files', S.repo, S.branch);
  const o = document.createElement('div');
  o.className = 'overlay';
  o.innerHTML = '<div class="modal"><input class="in" id="pf" placeholder="Go to file"><div id="pl" class="pl"></div></div>';
  document.body.appendChild(o);
  const draw = () => {
    const q = $('#pf').value.toLowerCase();
    $('#pl').innerHTML = files.filter((f) => f.toLowerCase().includes(q)).slice(0, 50).map((f) => `<div class="row2" data-f="${esc(f)}">${ic('file')} ${esc(f)}</div>`).join('');
  };
  draw(); $('#pf').focus();
  $('#pf').addEventListener('input', draw);
  o.addEventListener('click', (e) => {
    const r = e.target.closest('[data-f]');
    if (r) { o.remove(); safe(() => A.viewFile(r.dataset.f)); } else if (e.target === o) o.remove();
  });
};
A.viewFile = (p) => { S.blob = p; S.tab = 'code'; return render(); };

async function blobView() {
  const p = S.blob;
  const f = await call('repo:file', S.repo, S.branch, p);
  const isMd = /\.md$/i.test(p);
  const ext = (p.includes('.') ? p.split('.').pop() : p).toLowerCase();
  const lines = f.binary ? [] : f.content.replace(/\n$/, '').split('\n');
  let body;
  if (f.binary) body = '<div class="muted pad center">Binary file hai, dikhai nahi de sakti.</div>';
  else if (!f.content) body = '<div class="muted pad center">This file is empty.</div>';
  else if (isMd && !S.raw) body = `<div class="md">${md(f.content)}</div>`;
  else {
    const shown = lines.length > 4000 ? lines.slice(0, 4000) : lines;
    const rows = f.content.length < 300000 && !isMd ? hl(shown.join('\n'), ext) : shown.map(esc);
    body = `<table class="blob">${rows.map((l, i) => `<tr><td class="num">${i + 1}</td><td class="src">${l}</td></tr>`).join('')}</table>`;
  }
  const segs = p.split('/');
  $('#tab').innerHTML = `<div class="crumbs"><a class="link strong" data-act="cd" data-arg="">${esc(S.repo)}</a> <span class="muted">/</span> ${segs.map((x, i, a) => (i < a.length - 1 ? `<a class="link" data-act="cd" data-arg="${esc(a.slice(0, i + 1).join('/'))}">${esc(x)}</a>` : `<b>${esc(x)}</b>`)).join(' <span class="muted">/</span> ')}</div>
  <div class="box"><div class="boxhead blobhead"><span class="muted">${f.binary ? 'binary' : plural(lines.length, 'line')} · ${fmtSize(f.size || 0)}</span><span class="grow"></span>${isMd ? `<button class="btn sm" data-act="toggleRaw">${S.raw ? 'Preview' : 'Code'}</button>` : ''}<button class="ib sm" data-act="copy" data-arg="${esc(p)}" title="Copy file">${ic('copy')}</button><button class="ib sm" data-act="fileHistory" data-arg="${esc(p)}" title="History">${ic('history')}</button><button class="ib sm" data-act="editFile" data-arg="${esc(p)}" title="Edit file">${ic('pencil')}</button><button class="ib sm danger" data-act="delFile" data-arg="${esc(p)}" title="Delete file">${ic('trash')}</button></div>${body}</div>`;
}
A.toggleRaw = () => { S.raw = !S.raw; return render(); };
A.copy = async (p) => { const f = await call('repo:file', S.repo, S.branch, p); await navigator.clipboard.writeText(f.content); toast('Copy ho gaya'); };
A.fileHistory = (p) => { S.hist = p; S.tab = 'commits'; S.commit = null; return render(); };
A.editFile = async (p) => {
  const f = await call('repo:file', S.repo, S.branch, p);
  if (f.binary) throw new Error('Binary file edit nahi hoti.');
  const m = await modal('Editing ' + p, [{ label: 'Content', type: 'textarea', rows: 16, value: f.content }, { label: 'Commit message', value: 'Update ' + p }], 'Commit changes');
  if (!m) return;
  await call('repo:write', S.repo, p, m[0], m[1]);
  S.blob = p; S.tab = 'code';
  await render();
};
A.delFile = async (p) => {
  if (!confirm(`${p} delete karni hai?`)) return;
  await call('repo:deleteFile', S.repo, p, 'Delete ' + p);
  await A.cd(p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '');
};

/* ---------- Commits ---------- */
async function tabCommits() {
  if (S.commit) {
    const d = await call('repo:show', S.repo, S.commit);
    $('#tab').innerHTML = `<div class="toolbar"><button class="btn sm" data-act="tab" data-arg="commits">← Commits</button><b>${esc(S.commit.slice(0, 7))}</b></div>${diffView(d)}`;
    return;
  }
  const log = await call('repo:log', S.repo, S.branch, S.hist);
  const groups = {};
  log.forEach((c) => (groups[c.date.slice(0, 10)] = groups[c.date.slice(0, 10)] || []).push(c));
  $('#tab').innerHTML = `<div class="toolbar"><h2 class="grow">Commits <span class="muted small">${S.hist ? '· ' + esc(S.hist) + ' ' : ''}on ${esc(S.branch)}</span></h2></div>` +
    (Object.entries(groups).map(([d, cs]) => `<div class="muted day">${ic('history', 14)} Commits on ${esc(fmtDate(d))}</div><div class="box">${cs.map((c) => `<div class="crow" data-act="showCommit" data-arg="${c.hash}"><div class="grow"><b>${esc(c.subject)}</b><div class="muted small">${avatar(c.author, 16)} ${esc(c.author)} committed at ${esc(c.date.slice(11))}</div></div><code class="hashbtn">${c.hash.slice(0, 7)}</code></div>`).join('')}</div>`).join('') || '<div class="muted pad center">No commits</div>');
}
A.showCommit = (h) => { S.commit = h; S.tab = 'commits'; S.hist = null; return render(); };

/* ---------- Branches ---------- */
async function tabBranches() {
  const { rows, base } = await call('repo:branchList', S.repo);
  $('#tab').innerHTML = `<div class="toolbar"><h2 class="grow">Branches</h2><button class="btn green" data-act="newBranch">New branch</button></div>
  <div class="box"><div class="boxhead">All branches <span class="counter">${rows.length}</span></div>${rows.map((r) => `<div class="irow"><div class="grow"><a class="link strong" data-act="switchBranch" data-arg="${esc(r.name)}">${ic('git-branch')} ${esc(r.name)}</a> ${r.current ? '<span class="label">current</span>' : ''}${r.name === base ? ' <span class="label">default</span>' : ''}<div class="muted small">${esc(r.subject)} · ${esc(r.author)} · ${esc(r.when)}</div></div>${base && r.name !== base ? `<span class="muted small">${r.behind} behind · ${r.ahead} ahead</span>` : ''}${r.current || r.name === base ? '' : `<button class="ib sm danger" data-act="delBranch" data-arg="${esc(r.name)}" title="Delete branch">${ic('trash')}</button>`}</div>`).join('')}</div>`;
}
A.delBranch = async (b) => {
  if (!confirm(`Branch "${b}" delete karni hai?`)) return;
  await call('repo:deleteBranch', S.repo, b);
  await refreshBranches();
  toast('Branch delete ho gayi');
  await render();
};

/* ---------- Issues & Pull requests ---------- */
const itemIcon = (kind, st) => stIcon(kind, st);
async function tabItems(kind) {
  if (S.item && S.item.startsWith(kind + ':')) return itemView(kind, S.item.split(':')[1]);
  const items = await call('item:list', S.repo, kind);
  const open = items.filter((i) => i.state === 'open'), closed = items.filter((i) => i.state !== 'open');
  const shown = (S.filter === 'open' ? open : closed).slice().reverse();
  $('#tab').innerHTML = `<div class="toolbar"><input class="in grow" data-filter="#ilist" placeholder="Search or filter ${KIND[kind].toLowerCase()}s…"><button class="btn green" data-act="newItem" data-arg="${kind}">New ${KIND[kind].toLowerCase()}</button></div>
  <div class="box"><div class="boxhead"><a class="tgl ${S.filter === 'open' ? 'on' : ''}" data-act="filter" data-arg="open">${ic(kind === 'issues' ? 'issue-opened' : 'git-pull-request')} ${open.length} Open</a><a class="tgl ${S.filter === 'closed' ? 'on' : ''}" data-act="filter" data-arg="closed">${ic('check')} ${closed.length} Closed</a></div>
  <div id="ilist">${shown.map((i) => `<div class="irow" data-act="showItem" data-arg="${kind}:${i.id}">${itemIcon(kind, i.state)}<div class="grow"><b>${esc(i.title)}</b> ${chips(i.labels)}<div class="muted small">#${i.id} ${i.state === 'open' ? 'opened' : i.state} ${ago(i.created)} by ${esc(i.author || S.user.name)}${i.source ? ` · ${esc(i.source)} → ${esc(i.target)}` : ''}</div></div><span class="muted small">${i.comments.length ? plural(i.comments.length, 'comment') : ''}</span></div>`).join('')}</div>
  ${shown.length ? '' : `<div class="muted pad center">No ${S.filter} ${KIND[kind].toLowerCase()}s.</div>`}</div>`;
}
A.filter = (f) => { S.filter = f; return render(); };
A.newItem = async (kind) => {
  const fields = [{ label: 'Title' }, { label: 'Description (Markdown chalta hai)', type: 'textarea', rows: 8 }];
  if (kind === 'prs') {
    if (S.branches.length < 2) throw new Error('PR ke liye kam se kam 2 branches chahiye. Pehle Code tab me branch banao.');
    const other = S.branches.find((b) => b !== S.branch) || S.branches[0];
    fields.push({ label: 'Compare (source branch)', type: 'select', options: S.branches, value: S.branch });
    fields.push({ label: 'Base (target branch)', type: 'select', options: S.branches, value: S.branches.includes('main') && S.branch !== 'main' ? 'main' : other });
  }
  fields.push({ label: 'Labels (comma se: bug, enhancement, question, documentation, help wanted)' });
  const m = await modal('New ' + KIND[kind].toLowerCase(), fields, 'Submit new ' + KIND[kind].toLowerCase());
  if (!m) return;
  const o = { title: m[0], body: m[1], labels: m[kind === 'prs' ? 4 : 2] };
  if (kind === 'prs') { if (m[2] === m[3]) throw new Error('Source aur target alag hone chahiye.'); o.source = m[2]; o.target = m[3]; }
  await call('item:create', S.repo, kind, o);
  S.tab = kind; S.item = null;
  await render();
};
const cbox = (author, when, text) => `<div class="cbox">${avatar(author, 32)}<div class="body"><div class="head"><b>${esc(author)}</b> commented ${ago(when)}</div><div class="md sm-pad">${md(text) || '<span class="muted">No description provided.</span>'}</div></div></div>`;
async function itemView(kind, id) {
  const it = (await call('item:list', S.repo, kind)).find((x) => x.id == id);
  if (!it) { S.item = null; return tabItems(kind); }
  const pr = kind === 'prs', open = it.state === 'open', arg = `${kind}:${id}`;
  let diff = '', rlog = [];
  if (pr) {
    try { diff = await call('repo:diff', S.repo, it.target, it.source); } catch {}
    try { rlog = await call('repo:rangeLog', S.repo, it.target, it.source); } catch {}
  }
  const nfiles = (diff.match(/^diff --git /gm) || []).length;
  const tabs = pr ? `<nav class="subtabs"><a class="${S.prTab === 'conv' ? 'on' : ''}" data-act="prTab" data-arg="conv">Conversation <span class="counter">${it.comments.length}</span></a><a class="${S.prTab === 'commits' ? 'on' : ''}" data-act="prTab" data-arg="commits">Commits <span class="counter">${rlog.length}</span></a><a class="${S.prTab === 'files' ? 'on' : ''}" data-act="prTab" data-arg="files">Files changed <span class="counter">${nfiles}</span></a></nav>` : '';
  let main;
  if (pr && S.prTab === 'files') main = diffView(diff);
  else if (pr && S.prTab === 'commits') main = `<div class="box">${rlog.map((c) => `<div class="crow" data-act="showCommit" data-arg="${c.hash}"><div class="grow"><b>${esc(c.subject)}</b><div class="muted small">${esc(c.author)} committed at ${esc(c.date)}</div></div><code class="hashbtn">${c.hash.slice(0, 7)}</code></div>`).join('') || '<div class="muted pad center">No commits</div>'}</div>`;
  else {
    main = `${cbox(it.author || S.user.name, it.created, it.body)}${it.comments.map((c) => cbox(c.author || S.user.name, c.created, c.text)).join('')}
    ${pr && open ? `<div class="mergebox"><span class="ic open">${ic('git-merge', 24)}</span><div class="grow"><b>Ready to merge</b><div class="muted small">${esc(it.source)} → ${esc(it.target)}</div></div><button class="btn green" data-act="merge" data-arg="${id}">Merge pull request</button></div>` : ''}
    ${pr && it.state === 'merged' ? `<div class="mergebox merged"><span class="ic merged">${ic('git-merge', 24)}</span><div><b>Pull request successfully merged and closed</b><div class="muted small">${esc(it.source)} was merged into ${esc(it.target)}</div></div></div>` : ''}
    <div class="cbox">${avatar(S.user.name, 32)}<div class="body"><div class="head">Add a comment</div><div class="pad-s"><textarea id="cm" rows="5" placeholder="Leave a comment (Markdown chalta hai)"></textarea><div class="row end">${open ? `<button class="btn" data-act="setState" data-arg="${arg}:closed">Close ${pr ? 'pull request' : 'issue'}</button>` : it.state === 'closed' ? `<button class="btn" data-act="setState" data-arg="${arg}:open">Reopen</button>` : ''}<button class="btn green" data-act="postComment" data-arg="${arg}">Comment</button></div></div></div></div>`;
  }
  $('#tab').innerHTML = `<div class="toolbar"><button class="btn sm" data-act="tab" data-arg="${kind}">← Back</button><span class="grow"></span><button class="btn sm" data-act="editItem" data-arg="${arg}">Edit</button><button class="btn sm green" data-act="newItem" data-arg="${kind}">New ${KIND[kind].toLowerCase()}</button></div>
  <h2 class="item-t">${esc(it.title)} <span class="muted">#${it.id}</span></h2>
  <div class="item-m"><span class="state ${it.state}">${it.state === 'open' ? 'Open' : it.state === 'merged' ? 'Merged' : 'Closed'}</span> <span class="muted"><b>${esc(it.author || S.user.name)}</b> ${pr ? `wants to merge <code>${esc(it.source)}</code> into <code>${esc(it.target)}</code>` : 'opened this issue'} · ${ago(it.created)}</span></div>
  ${tabs}<div class="layout"><div>${main}</div><aside class="side"><div class="side-s"><h3>Labels</h3>${chips(it.labels) || '<span class="muted small">None yet</span>'}</div>${pr ? `<div class="side-s"><h3>Branches</h3><div class="small"><code>${esc(it.source)}</code> → <code>${esc(it.target)}</code></div></div>` : ''}</aside></div>`;
}
A.showItem = (arg) => { S.item = arg; S.prTab = 'conv'; return render(); };
A.prTab = (t) => { S.prTab = t; return render(); };
A.editItem = async (arg) => {
  const [kind, id] = arg.split(':');
  const it = (await call('item:list', S.repo, kind)).find((x) => x.id == id);
  const m = await modal('Edit', [{ label: 'Title', value: it.title }, { label: 'Description', type: 'textarea', rows: 8, value: it.body }, { label: 'Labels (comma se)', value: (it.labels || []).join(', ') }], 'Save changes');
  if (!m) return;
  await call('item:edit', S.repo, kind, id, m[0], m[1], m[2]);
  await render();
};
A.postComment = async (arg) => {
  const [kind, id] = arg.split(':');
  await call('item:comment', S.repo, kind, id, $('#cm').value);
  await render();
};
A.setState = async (arg) => {
  const [kind, id, state] = arg.split(':');
  await call('item:state', S.repo, kind, id, state);
  await render();
};
A.merge = async (id) => {
  if (!confirm('Is pull request ko merge karna hai?')) return;
  await call('pr:merge', S.repo, id);
  await refreshBranches();
  toast('Merge ho gaya');
  await render();
};

/* ---------- Releases, Insights, Search, Settings ---------- */
async function tabReleases() {
  const tags = await call('repo:tags', S.repo);
  $('#tab').innerHTML = `<div class="toolbar"><h2 class="grow">Releases</h2><button class="btn green" data-act="newRelease">Draft a new release</button></div>${tags.map((t) => `<div class="box rel"><div class="boxhead">${ic('tag')} <b>${esc(t.name)}</b><span class="muted small">${esc(t.date)}</span><span class="grow"></span><button class="btn sm" data-act="zip" data-arg="${esc(t.name)}">${ic('download')} Source code (zip)</button><button class="ib sm danger" data-act="delTag" data-arg="${esc(t.name)}" title="Delete tag">${ic('trash')}</button></div><div class="md">${md(t.notes)}</div></div>`).join('') || '<div class="box"><div class="muted pad center">Abhi koi release nahi hai.</div></div>'}`;
}
A.newRelease = async () => {
  const m = await modal(`New release (branch: ${S.branch})`, [{ label: 'Tag (jaise v1.0.0)' }, { label: 'Release notes', type: 'textarea', rows: 8 }], 'Publish release');
  if (!m) return;
  await call('repo:newTag', S.repo, m[0].trim(), m[1], S.branch);
  S.tab = 'releases';
  await render();
};
A.delTag = async (t) => {
  if (!confirm(`Tag "${t}" delete karna hai?`)) return;
  await call('repo:deleteTag', S.repo, t);
  await render();
};
async function tabInsights() {
  const [cs, sum, wk] = await Promise.all([call('repo:contributors', S.repo, S.branch), call('repo:summary', S.repo, S.branch), call('repo:activity', S.repo, S.branch)]);
  const max = Math.max(1, ...cs.map((c) => c.count)), wmax = Math.max(1, ...wk);
  $('#tab').innerHTML = `<div class="layout"><div><h3 class="h-first">Commit activity <span class="muted small">last 12 weeks</span></h3><div class="box pad"><div class="chart">${wk.map((n, i) => `<div class="col" title="${n} commits"><div class="colbar" style="height:${(n * 100) / wmax}%"></div><span class="small muted">${i === 11 ? 'now' : '-' + (11 - i) + 'w'}</span></div>`).join('')}</div></div>
  <h3>Contributors</h3><p class="muted">${plural(sum.commits, 'commit')} on ${esc(S.branch)}</p><div class="box">${cs.map((c) => `<div class="crow">${avatar(c.name, 20)}<b class="who">${esc(c.name)}</b><div class="bar grow"><div class="fill" style="width:${(c.count * 100) / max}%"></div></div><span class="muted">${plural(c.count, 'commit')}</span></div>`).join('')}</div></div>
  <aside class="side"><div class="side-s"><h3>Pulse</h3><div class="small">${ic('git-branch')} ${plural(S.branches.length, 'branch')}<br>${ic('tag')} ${plural(sum.tags, 'tag')}<br>${ic('history')} ${plural(sum.commits, 'commit')}</div></div></aside></div>`;
}
async function tabSearch() {
  $('#tab').innerHTML = `<div class="toolbar"><input class="in grow" id="q" placeholder="Search code in this repository (branch: ${esc(S.branch)})"><button class="btn green" data-act="doSearch">Search</button></div><div id="res"></div>`;
  $('#q').addEventListener('keydown', (e) => { if (e.key === 'Enter') safe(A.doSearch); });
}
A.doSearch = async () => {
  const q = $('#q').value.trim();
  if (!q) return;
  const r = await call('repo:search', S.repo, S.branch, q);
  const g = {};
  r.forEach((l) => { const m = l.match(/^(.*?):(\d+):(.*)$/); if (m) (g[m[1]] = g[m[1]] || []).push({ n: m[2], t: m[3] }); });
  $('#res').innerHTML = r.length ? `<p class="muted">${plural(r.length, 'result')}</p>${Object.entries(g).map(([f, rows]) => `<div class="box"><div class="boxhead"><a class="link" data-act="viewFile" data-arg="${esc(f)}">${esc(f)}</a></div><table class="blob">${rows.map((x) => `<tr><td class="num">${x.n}</td><td class="src">${esc(x.t)}</td></tr>`).join('')}</table></div>`).join('')}` : '<p class="muted">Kuch nahi mila</p>';
};
async function tabSettings() {
  $('#tab').innerHTML = `<div class="narrow"><h2>General</h2>
  <div class="box pad"><h3 class="h-first">Repository name</h3><div class="toolbar" style="margin:0"><input class="in grow" id="rn" value="${esc(S.repo)}"><button class="btn" data-act="rename">Rename</button></div></div>
  <div class="box pad"><h3 class="h-first">Description</h3><div class="toolbar" style="margin:0"><input class="in grow" id="rd" value="${esc(S.meta.description || '')}"><button class="btn" data-act="saveDesc">Save</button></div></div>
  <h2 class="danger-t">Danger Zone</h2><div class="box pad danger-box"><div class="toolbar" style="margin:0"><div class="grow"><b>Delete this repository</b><div class="muted small">Once deleted, there is no going back.</div></div><button class="btn danger" data-act="delRepo">Delete this repository</button></div></div></div>`;
}
A.rename = async () => { S.repo = await call('repo:rename', S.repo, $('#rn').value); toast('Rename ho gaya'); await render(); };
A.saveDesc = async () => { await call('repo:setDesc', S.repo, $('#rd').value); toast('Save ho gaya'); await render(); };
A.delRepo = async () => {
  const m = await modal('Delete repository', [{ label: `Type "${S.repo}" to confirm. Ye wapas nahi aayega.` }], 'I understand, delete this repository');
  if (!m) return;
  if (m[0].trim() !== S.repo) throw new Error('Naam match nahi hua.');
  await call('repo:delete', S.repo);
  toast('Repository delete ho gayi');
  await home();
};

/* ---------- Start ---------- */
(async () => {
  let t = null;
  try { t = localStorage.getItem('theme'); } catch {}
  setTheme(t || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  await safe(async () => { S.user = await call('settings:get'); await home(); });
})();
