export function createStartMenu(onSelectMode, onContinue) {
  const menu = document.createElement('main');
  menu.className = 'start-menu';
  menu.setAttribute('aria-labelledby', 'start-menu-title');

  const title = document.createElement('h1');
  title.id = 'start-menu-title';
  title.className = 'start-menu-title';
  title.textContent = '4D TETRIS';

  const choices = document.createElement('div');
  choices.className = 'start-menu-choices';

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

    button.append(label);
    choices.append(button);
  }

  menu.append(title, choices);
  return {
    element: menu,
    setContinueVisible(visible) {
      continueButton.hidden = !visible;
    },
  };
}
