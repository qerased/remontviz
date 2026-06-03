import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonTextarea,
  IonTitle,
  IonToast,
  IonToolbar
} from '@ionic/react';
import { FormEvent, useEffect, useState } from 'react';
import { useHistory } from 'react-router';

import { api, Suggestion } from '../api';
import { EmptyState } from '../components';

export function SuggestionsPage() {
  const history = useHistory();
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  async function load() {
    setSuggestions(await api.suggestions());
  }

  useEffect(() => {
    load().catch((error) => setToastMessage(error instanceof Error ? error.message : 'Не удалось загрузить'));
  }, []);

  async function create(event: FormEvent) {
    event.preventDefault();
    try {
      await api.createSuggestion({
        url: url.trim(),
        title: title.trim() || null,
        notes: notes.trim() || null
      });
      setUrl('');
      setTitle('');
      setNotes('');
      await load();
    } catch (error) {
      setToastMessage(error instanceof Error ? error.message : 'Не удалось сохранить');
    }
  }

  async function remove(id: number) {
    try {
      await api.deleteSuggestion(id);
      await load();
    } catch (error) {
      setToastMessage(error instanceof Error ? error.message : 'Не удалось удалить');
    }
  }

  function addFromSuggestion(suggestion: Suggestion) {
    const params = new URLSearchParams({
      url: suggestion.url,
      suggestionId: String(suggestion.id)
    });
    if (suggestion.title) params.set('title', suggestion.title);
    history.push(`/add?${params.toString()}`);
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Предложения</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <IonRefresher slot="fixed" onIonRefresh={(event) => load().finally(() => event.detail.complete())}>
          <IonRefresherContent />
        </IonRefresher>
        <main className="page-shell">
          <form className="form-card suggestion-form" onSubmit={create}>
            <IonList>
              <IonItem>
                <IonInput
                  required
                  label="Ссылка"
                  labelPlacement="stacked"
                  type="url"
                  value={url}
                  onIonInput={(event) => setUrl(String(event.detail.value ?? ''))}
                />
              </IonItem>
              <IonItem>
                <IonInput
                  label="Название"
                  labelPlacement="stacked"
                  value={title}
                  onIonInput={(event) => setTitle(String(event.detail.value ?? ''))}
                />
              </IonItem>
              <IonItem>
                <IonTextarea
                  label="Заметка"
                  labelPlacement="stacked"
                  value={notes}
                  onIonInput={(event) => setNotes(String(event.detail.value ?? ''))}
                />
              </IonItem>
              <IonItem lines="none">
                <IonButton type="submit" expand="block">
                  Добавить ссылку
                </IonButton>
              </IonItem>
            </IonList>
          </form>

          <div className="section-title">Не обработано</div>
          {suggestions.length === 0 ? (
            <EmptyState text="Пока нет ссылок для обработки." />
          ) : (
            <IonList className="plain-list" inset>
              {suggestions.map((suggestion) => (
                <IonItem key={suggestion.id}>
                  <IonLabel>
                    <h2>{suggestion.title || suggestion.url}</h2>
                    {suggestion.title && <p>{suggestion.url}</p>}
                    {suggestion.notes && <p>{suggestion.notes}</p>}
                  </IonLabel>
                  <IonButtons slot="end">
                    <IonButton onClick={() => addFromSuggestion(suggestion)}>Добавить</IonButton>
                    <IonButton color="danger" onClick={() => remove(suggestion.id)}>
                      Удалить
                    </IonButton>
                  </IonButtons>
                </IonItem>
              ))}
            </IonList>
          )}
        </main>
        <IonToast
          isOpen={Boolean(toastMessage)}
          message={toastMessage}
          duration={3500}
          onDidDismiss={() => setToastMessage('')}
        />
      </IonContent>
    </IonPage>
  );
}
