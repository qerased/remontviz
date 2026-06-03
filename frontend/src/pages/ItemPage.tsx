import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  IonToggle,
  IonTitle,
  IonToolbar
} from '@ionic/react';
import { FormEvent, useEffect, useState } from 'react';
import { RouteComponentProps, useHistory } from 'react-router';

import { api, Category, imageUrl, Item, Room } from '../api';
import { EmptyState, LinkItem } from '../components';
import { money } from '../format';

type Props = RouteComponentProps<{ id: string }>;

export function ItemPage({ match }: Props) {
  const id = Number(match.params.id);
  const history = useHistory();
  const [item, setItem] = useState<Item | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editRoomId, setEditRoomId] = useState<number>();
  const [editCategoryId, setEditCategoryId] = useState<number>();
  const [editTitle, setEditTitle] = useState('');
  const [editLinkLabel, setEditLinkLabel] = useState('');
  const [editUrl, setEditUrl] = useState('');
  const [editDimensions, setEditDimensions] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editQuantity, setEditQuantity] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editIsSelected, setEditIsSelected] = useState(false);
  const [editFile, setEditFile] = useState<File | null>(null);

  async function load() {
    const [nextItem, nextRooms, nextCategories] = await Promise.all([api.item(id), api.rooms(), api.categories()]);
    setItem(nextItem);
    setRooms(nextRooms);
    setCategories(nextCategories);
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

  function startEditing(current: Item) {
    setEditRoomId(current.room_id);
    setEditCategoryId(current.category_id);
    setEditTitle(current.title);
    setEditLinkLabel(current.link_label ?? '');
    setEditUrl(current.url ?? '');
    setEditDimensions(current.dimensions ?? '');
    setEditPrice(current.price === null ? '' : String(current.price));
    setEditQuantity(current.quantity === null ? '' : String(current.quantity));
    setEditNotes(current.notes ?? '');
    setEditIsSelected(current.is_selected);
    setEditFile(null);
    setIsEditing(true);
  }

  async function saveEdit(event: FormEvent) {
    event.preventDefault();
    if (!item || !editRoomId || !editCategoryId || !editTitle.trim()) return;
    const price = editPrice ? Number(editPrice) : null;
    const quantity = editQuantity ? Number(editQuantity) : null;

    const updated = await api.updateItem(item.id, {
      room_id: editRoomId,
      category_id: editCategoryId,
      title: editTitle.trim(),
      link_label: editLinkLabel.trim() || null,
      url: editUrl.trim() || null,
      dimensions: editDimensions.trim() || null,
      price,
      quantity,
      total_price: price !== null && quantity !== null ? price * quantity : null,
      is_selected: editIsSelected,
      notes: editNotes.trim() || null
    });
    const withImage = editFile ? await api.uploadImage(updated.id, editFile) : updated;
    setItem(withImage);
    setIsEditing(false);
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
              {isEditing ? (
                <form onSubmit={saveEdit}>
                  <IonList inset>
                    <IonItem>
                      <IonSelect
                        label="Комната"
                        labelPlacement="stacked"
                        value={editRoomId}
                        onIonChange={(event) => setEditRoomId(event.detail.value)}
                      >
                        {rooms.map((room) => (
                          <IonSelectOption key={room.id} value={room.id}>
                            {room.name}
                          </IonSelectOption>
                        ))}
                      </IonSelect>
                    </IonItem>
                    <IonItem>
                      <IonSelect
                        label="Категория"
                        labelPlacement="stacked"
                        value={editCategoryId}
                        onIonChange={(event) => setEditCategoryId(event.detail.value)}
                      >
                        {categories.map((category) => (
                          <IonSelectOption key={category.id} value={category.id}>
                            {category.name}
                          </IonSelectOption>
                        ))}
                      </IonSelect>
                    </IonItem>
                    <IonItem>
                      <IonInput
                        required
                        label="Название"
                        labelPlacement="stacked"
                        value={editTitle}
                        onIonInput={(event) => setEditTitle(String(event.detail.value ?? ''))}
                      />
                    </IonItem>
                    <IonItem>
                      <IonInput
                        label="Название ссылки"
                        labelPlacement="stacked"
                        value={editLinkLabel}
                        onIonInput={(event) => setEditLinkLabel(String(event.detail.value ?? ''))}
                      />
                    </IonItem>
                    <IonItem>
                      <IonInput
                        label="Ссылка"
                        labelPlacement="stacked"
                        type="url"
                        value={editUrl}
                        onIonInput={(event) => setEditUrl(String(event.detail.value ?? ''))}
                      />
                    </IonItem>
                    <IonItem>
                      <IonInput
                        label="Размеры"
                        labelPlacement="stacked"
                        value={editDimensions}
                        onIonInput={(event) => setEditDimensions(String(event.detail.value ?? ''))}
                      />
                    </IonItem>
                    <IonItem>
                      <IonInput
                        label="Цена"
                        labelPlacement="stacked"
                        type="number"
                        value={editPrice}
                        onIonInput={(event) => setEditPrice(String(event.detail.value ?? ''))}
                      />
                    </IonItem>
                    <IonItem>
                      <IonInput
                        label="Количество"
                        labelPlacement="stacked"
                        type="number"
                        value={editQuantity}
                        onIonInput={(event) => setEditQuantity(String(event.detail.value ?? ''))}
                      />
                    </IonItem>
                    <IonItem>
                      <IonTextarea
                        label="Заметка"
                        labelPlacement="stacked"
                        value={editNotes}
                        onIonInput={(event) => setEditNotes(String(event.detail.value ?? ''))}
                      />
                    </IonItem>
                    <IonItem>
                      <IonLabel>Берем</IonLabel>
                      <IonToggle
                        slot="end"
                        checked={editIsSelected}
                        onIonChange={(event) => setEditIsSelected(event.detail.checked)}
                      />
                    </IonItem>
                    <IonItem className="file-item">
                      <IonLabel position="stacked">Добавить картинку</IonLabel>
                      <input
                        className="file-input"
                        type="file"
                        accept="image/*"
                        onChange={(event) => setEditFile(event.currentTarget.files?.[0] ?? null)}
                      />
                    </IonItem>
                    <IonItem lines="none">
                      <div className="detail-actions">
                        <IonButton type="submit">Сохранить</IonButton>
                        <IonButton type="button" fill="outline" color="medium" onClick={() => setIsEditing(false)}>
                          Отмена
                        </IonButton>
                      </div>
                    </IonItem>
                  </IonList>
                </form>
              ) : (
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
                  <div className="detail-actions">
                    <IonButton onClick={() => startEditing(item)}>Редактировать</IonButton>
                    <IonButton color="danger" onClick={deleteItem}>
                      Удалить
                    </IonButton>
                  </div>
                </IonItem>
              </IonList>
              )}
            </div>
          </>
        )}
      </IonContent>
    </IonPage>
  );
}
