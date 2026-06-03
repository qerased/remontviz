import React from 'react';
import { createRoot } from 'react-dom/client';
import { Redirect, Route } from 'react-router-dom';
import {
  IonApp,
  IonIcon,
  IonLabel,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonTabs,
  setupIonicReact
} from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import {
  addCircleOutline,
  checkmarkCircleOutline,
  checkboxOutline,
  gitCompareOutline,
  gridOutline,
  homeOutline,
  linkOutline
} from 'ionicons/icons';

import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import '@ionic/react/css/padding.css';
import '@ionic/react/css/flex-utils.css';
import './styles.css';

import { AddItemPage } from './pages/AddItemPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { ItemPage } from './pages/ItemPage';
import { RoomsPage } from './pages/RoomsPage';
import { SelectedPage } from './pages/SelectedPage';
import { SuggestionsPage } from './pages/SuggestionsPage';
import { TasksPage } from './pages/TasksPage';
import { TournamentPage } from './pages/TournamentPage';

setupIonicReact();

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <IonApp>
      <IonReactRouter>
        <IonTabs>
          <IonRouterOutlet>
            <Route exact path="/rooms" component={RoomsPage} />
            <Route exact path="/categories" component={CategoriesPage} />
            <Route exact path="/suggestions" component={SuggestionsPage} />
            <Route exact path="/tournament" component={TournamentPage} />
            <Route exact path="/tasks" component={TasksPage} />
            <Route exact path="/selected" component={SelectedPage} />
            <Route exact path="/add" component={AddItemPage} />
            <Route exact path="/items/:id" component={ItemPage} />
            <Route exact path="/">
              <Redirect to="/rooms" />
            </Route>
          </IonRouterOutlet>
          <IonTabBar slot="bottom">
            <IonTabButton tab="rooms" href="/rooms">
              <IonIcon icon={homeOutline} />
              <IonLabel>Комнаты</IonLabel>
            </IonTabButton>
            <IonTabButton tab="categories" href="/categories">
              <IonIcon icon={gridOutline} />
              <IonLabel>Категории</IonLabel>
            </IonTabButton>
            <IonTabButton tab="suggestions" href="/suggestions">
              <IonIcon icon={linkOutline} />
              <IonLabel>Предложения</IonLabel>
            </IonTabButton>
            <IonTabButton tab="tournament" href="/tournament">
              <IonIcon icon={gitCompareOutline} />
              <IonLabel>Турнир</IonLabel>
            </IonTabButton>
            <IonTabButton tab="tasks" href="/tasks">
              <IonIcon icon={checkboxOutline} />
              <IonLabel>Задачи</IonLabel>
            </IonTabButton>
            <IonTabButton tab="selected" href="/selected">
              <IonIcon icon={checkmarkCircleOutline} />
              <IonLabel>Берем</IonLabel>
            </IonTabButton>
            <IonTabButton tab="add" href="/add">
              <IonIcon icon={addCircleOutline} />
              <IonLabel>Добавить</IonLabel>
            </IonTabButton>
          </IonTabBar>
        </IonTabs>
      </IonReactRouter>
    </IonApp>
  </React.StrictMode>
);
