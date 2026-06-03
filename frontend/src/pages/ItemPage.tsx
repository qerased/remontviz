import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonToggle,
  IonTitle,
  IonToolbar
} from '@ionic/react';
import { useEffect, useState } from 'react';
import { RouteComponentProps, useHistory } from 'react-router';

import { api, imageUrl, Item } from '../api';
import { EmptyState, LinkItem } from '../components';
import { money } from '../format';

type Props = RouteComponentProps<{ id: string }>;

export function ItemPage({ match }: Props) {
  const id = Number(match.params.id);
  const history = useHistory();
  const [item, setItem] = useState<Item | null>(null);

  async function load() {
    setItem(await api.item(id));
  }

  useEffect(() => {
    load().catch(console.error);
  }, [id]);

  async function toggleSelected(next: boolean) {
    const updated = await api.updateItem(id, { is_selected: next });
    setItem(updated);
  }

  async function deleteItem() {
    const confirmed = window.confirm('Удалить эту позицию?');
    if (!confirmed) return;
    await api.deleteItem(id);
    history.replace('/rooms');
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/rooms" />
          </IonButtons>
          <IonTitle>{item?.title ?? 'Позиция'}</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        {!item ? (
          <EmptyState text="Загрузка..." />
        ) : (
          <>
            {item.images[0] ? (
              <img className="detail-image" src={imageUrl(item.images[0])} alt={item.title} />
            ) : (
              <div className="detail-image item-cover placeholder">Нет картинки</div>
            )}
            <div className="detail-panel">
              <IonList inset>
                <IonItem>
                  <IonLabel>
                    <h1>{item.title}</h1>
                    <p>
                      {item.room.name} · {item.category.name}
                    </p>
                  </IonLabel>
                </IonItem>
                <IonItem>
                  <IonLabel>Цена</IonLabel>
                  <IonLabel slot="end">{money(item.price)}</IonLabel>
                </IonItem>
                <IonItem>
                  <IonLabel>Количество</IonLabel>
                  <IonLabel slot="end">{item.quantity ?? 'Не указано'}</IonLabel>
                </IonItem>
                <IonItem>
                  <IonLabel>Итого</IonLabel>
                  <IonLabel slot="end">{money(item.total_price ?? item.price)}</IonLabel>
                </IonItem>
                <IonItem>
                  <IonLabel>Размеры</IonLabel>
                  <IonLabel slot="end">{item.dimensions ?? 'Не указано'}</IonLabel>
                </IonItem>
                <IonItem>
                  <IonLabel>Берем</IonLabel>
                  <IonToggle
                    slot="end"
                    checked={item.is_selected}
                    onIonChange={(event) => toggleSelected(event.detail.checked)}
                  />
                </IonItem>
                {item.notes && (
                  <IonItem>
                    <IonLabel>
                      <h2>Заметка</h2>
                      <p>{item.notes}</p>
                    </IonLabel>
                  </IonItem>
                )}
                <LinkItem item={item} />
                <IonItem lines="none">
                  <IonButton color="danger" expand="block" onClick={deleteItem}>
                    Удалить
                  </IonButton>
                </IonItem>
              </IonList>
            </div>
          </>
        )}
      </IonContent>
    </IonPage>
  );
}
