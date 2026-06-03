import {
  IonButton,
  IonCheckbox,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonTitle,
  IonToast,
  IonToolbar
} from '@ionic/react';
import { FormEvent, useEffect, useState } from 'react';

import { api, Task } from '../api';
import { EmptyState } from '../components';

export function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [text, setText] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  async function load() {
    setTasks(await api.tasks());
  }

  useEffect(() => {
    load().catch((error) => setToastMessage(error instanceof Error ? error.message : 'Не удалось загрузить'));
  }, []);

  async function create(event: FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    try {
      await api.createTask(text.trim());
      setText('');
      await load();
    } catch (error) {
      setToastMessage(error instanceof Error ? error.message : 'Не удалось добавить задачу');
    }
  }

  async function toggle(task: Task, isDone: boolean) {
    try {
      const updated = await api.updateTask(task.id, { is_done: isDone });
      setTasks((current) =>
        current
          .map((candidate) => (candidate.id === task.id ? updated : candidate))
          .sort((a, b) => Number(a.is_done) - Number(b.is_done) || b.id - a.id)
      );
    } catch (error) {
      setToastMessage(error instanceof Error ? error.message : 'Не удалось обновить задачу');
    }
  }

  async function remove(task: Task) {
    try {
      await api.deleteTask(task.id);
      setTasks((current) => current.filter((candidate) => candidate.id !== task.id));
    } catch (error) {
      setToastMessage(error instanceof Error ? error.message : 'Не удалось удалить задачу');
    }
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Задачи</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <IonRefresher slot="fixed" onIonRefresh={(event) => load().finally(() => event.detail.complete())}>
          <IonRefresherContent />
        </IonRefresher>
        <main className="page-shell">
          <form className="form-card task-form" onSubmit={create}>
            <IonList>
              <IonItem>
                <IonInput
                  required
                  label="Новая задача"
                  labelPlacement="stacked"
                  value={text}
                  onIonInput={(event) => setText(String(event.detail.value ?? ''))}
                />
              </IonItem>
              <IonItem lines="none">
                <IonButton type="submit" expand="block">
                  Добавить
                </IonButton>
              </IonItem>
            </IonList>
          </form>

          <div className="section-title">Список</div>
          {tasks.length === 0 ? (
            <EmptyState text="Пока нет задач." />
          ) : (
            <IonList className="plain-list" inset>
              {tasks.map((task) => (
                <IonItem key={task.id} className={task.is_done ? 'task-row done' : 'task-row'}>
                  <IonCheckbox
                    slot="start"
                    checked={task.is_done}
                    onIonChange={(event) => toggle(task, event.detail.checked)}
                  />
                  <IonLabel>{task.text}</IonLabel>
                  <IonButton slot="end" color="danger" fill="clear" onClick={() => remove(task)}>
                    Удалить
                  </IonButton>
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
