import './style.css';

const app = document.querySelector('#app');

if (!app) {
  throw new Error('App root element was not found.');
}

app.textContent = 'Tesserectris';
