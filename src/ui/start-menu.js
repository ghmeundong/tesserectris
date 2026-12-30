export function createStartMenu(onSelectMode, onContinue, onSettings, highScores = {}) {
  const menu = document.createElement('main');
  menu.className = 'start-menu';
  menu.setAttribute('aria-labelledby', 'start-menu-title');

  const title = document.createElement('h1');
  title.id = 'start-menu-title';
  title.className = 'start-menu-title';
  title.textContent = '4D TETRIS';

  const choices = document.createElement('div');
  choices.className = 'start-menu-choices';
  const highScoreLabels = new Map();

  const continueButton = document.createElement('button');
  continueButton.type = 'button';
  continueButton.className = 'start-menu-choice';
  continueButton.hidden = true;
  continueButton.addEventListener('click', onContinue);

  const continueLabel = document.createElement('span');
  continueLabel.className = 'start-menu-choice-title';
  continueLabel.textContent = 'Continue';
  continueButton.append(continueLabel);
  choices.append(continueButton);

  const modes = [
    {
      id: 'practice',
      title: 'Practice Mode',
    },
    {
      id: 'real',
      title: 'Classic Mode',
    },
    {
      id: 'endless',
      title: 'Endless Mode',
    },
  ];

  for (const mode of modes) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'start-menu-choice';
    button.addEventListener('click', () => onSelectMode(mode.id));

    const label = document.createElement('span');
    label.className = 'start-menu-choice-title';
    label.textContent = mode.title;

    const highScore = document.createElement('span');
    highScore.className = 'start-menu-high-score';
    const score = highScores[mode.id];
    highScore.hidden = score === undefined;
    if (score !== undefined) {
      highScore.textContent = `Highest score: ${score}`;
    }

    button.append(label, highScore);
    choices.append(button);
    highScoreLabels.set(mode.id, highScore);
  }

  const settingsButton = document.createElement('button');
  settingsButton.type = 'button';
  settingsButton.className = 'start-menu-choice start-menu-settings';
  settingsButton.addEventListener('click', onSettings);
  const settingsLabel = document.createElement('span');
  settingsLabel.className = 'start-menu-choice-title';
  settingsLabel.textContent = 'Settings';
  settingsButton.append(settingsLabel);
  choices.append(settingsButton);

  menu.append(title, choices);
  return {
    element: menu,
    setContinueVisible(visible) {
      continueButton.hidden = !visible;
    },
    setHighScore(mode, score) {
      const label = highScoreLabels.get(mode);
      if (!label) {
        throw new RangeError(`Unknown game mode: ${mode}`);
      }
      label.textContent = `Highest score: ${score}`;
      label.hidden = false;
    },
  };
}
