import {
  IonButton,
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
  IonTitle,
  IonToggle,
  IonToolbar
} from '@ionic/react';
import { FormEvent, useEffect, useState } from 'react';
import { useHistory, useLocation } from 'react-router';

import { api, Category, Room } from '../api';

export function AddItemPage() {
  const history = useHistory();
  const location = useLocation();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [roomId, setRoomId] = useState<number>();
  const [categoryId, setCategoryId] = useState<number>();
  const [newRoom, setNewRoom] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [title, setTitle] = useState('');
  const [linkLabel, setLinkLabel] = useState('');
  const [url, setUrl] = useState('');
  const [dimensions, setDimensions] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [notes, setNotes] = useState('');
  const [isSelected, setIsSelected] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  async function load() {
    const [nextRooms, nextCategories] = await Promise.all([api.rooms(), api.categories()]);
    setRooms(nextRooms);
    setCategories(nextCategories);
    setRoomId((current) => current ?? nextRooms[0]?.id);
    setCategoryId((current) => current ?? nextCategories[0]?.id);
  }

  useEffect(() => {
    load().catch(console.error);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const suggestedUrl = params.get('url');
    const suggestedTitle = params.get('title');
    if (suggestedUrl) {
      setUrl(suggestedUrl);
      setLinkLabel((current) => {
        if (current) return current;
        try {
          return new URL(suggestedUrl).hostname.replace(/^www\./, '');
        } catch {
          return 'Ссылка';
        }
      });
    }
    if (suggestedTitle) {
      setTitle(suggestedTitle);
    }
  }, [location.search]);

  async function save(event: FormEvent) {
    event.preventDefault();
    let finalRoomId = roomId;
    let finalCategoryId = categoryId;
    if (newRoom.trim()) {
      finalRoomId = (await api.createRoom(newRoom.trim())).id;
    }
    if (newCategory.trim()) {
      finalCategoryId = (await api.createCategory(newCategory.trim())).id;
    }
    if (!finalRoomId || !finalCategoryId || !title.trim()) return;
    const item = await api.createItem({
      room_id: finalRoomId,
      category_id: finalCategoryId,
      title: title.trim(),
      link_label: linkLabel.trim() || null,
      url: url.trim() || null,
      dimensions: dimensions.trim() || null,
      price: price ? Number(price) : null,
      quantity: quantity ? Number(quantity) : null,
      is_selected: isSelected,
      notes: notes.trim() || null
    });
    if (file) {
      await api.uploadImage(item.id, file);
    }
    const suggestionId = new URLSearchParams(location.search).get('suggestionId');
    if (suggestionId) {
      await api.deleteSuggestion(Number(suggestionId));
    }
    history.push(`/items/${item.id}`);
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Добавить</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <main className="page-shell">
          <form className="form-card" onSubmit={save}>
            <IonList>
              <IonItem>
                <IonSelect
                  label="Комната"
                  labelPlacement="stacked"
                  value={roomId}
                  onIonChange={(event) => setRoomId(event.detail.value)}
                >
                  {rooms.map((room) => (
                    <IonSelectOption key={room.id} value={room.id}>
                      {room.name}
                    </IonSelectOption>
                  ))}
                </IonSelect>
              </IonItem>
              <IonItem>
                <IonInput
                  label="Новая комната"
                  labelPlacement="stacked"
                  value={newRoom}
                  onIonInput={(event) => setNewRoom(String(event.detail.value ?? ''))}
                />
              </IonItem>
              <IonItem>
                <IonSelect
                  label="Категория"
                  labelPlacement="stacked"
                  value={categoryId}
                  onIonChange={(event) => setCategoryId(event.detail.value)}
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
                  label="Новая категория"
                  labelPlacement="stacked"
                  value={newCategory}
                  onIonInput={(event) => setNewCategory(String(event.detail.value ?? ''))}
                />
              </IonItem>
              <IonItem>
                <IonInput
                  required
                  label="Название"
                  labelPlacement="stacked"
                  value={title}
                  onIonInput={(event) => setTitle(String(event.detail.value ?? ''))}
                />
              </IonItem>
              <IonItem>
                <IonInput
                  label="Название ссылки"
                  labelPlacement="stacked"
                  value={linkLabel}
                  onIonInput={(event) => setLinkLabel(String(event.detail.value ?? ''))}
                />
              </IonItem>
              <IonItem>
                <IonInput
                  label="Ссылка"
                  labelPlacement="stacked"
                  type="url"
                  value={url}
                  onIonInput={(event) => setUrl(String(event.detail.value ?? ''))}
                />
              </IonItem>
              <IonItem>
                <IonInput
                  label="Размеры"
                  labelPlacement="stacked"
                  value={dimensions}
                  onIonInput={(event) => setDimensions(String(event.detail.value ?? ''))}
                />
              </IonItem>
              <IonItem>
                <IonInput
                  label="Цена"
                  labelPlacement="stacked"
                  type="number"
                  value={price}
                  onIonInput={(event) => setPrice(String(event.detail.value ?? ''))}
                />
              </IonItem>
              <IonItem>
                <IonInput
                  label="Количество"
                  labelPlacement="stacked"
                  type="number"
                  value={quantity}
                  onIonInput={(event) => setQuantity(String(event.detail.value ?? ''))}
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
              <IonItem>
                <IonLabel>Берем</IonLabel>
                <IonToggle slot="end" checked={isSelected} onIonChange={(event) => setIsSelected(event.detail.checked)} />
              </IonItem>
              <IonItem className="file-item">
                <IonLabel position="stacked">Картинка</IonLabel>
                <input
                  className="file-input"
                  type="file"
                  accept="image/*"
                  onChange={(event) => setFile(event.currentTarget.files?.[0] ?? null)}
                />
              </IonItem>
              <IonItem lines="none">
                <IonButton type="submit" expand="block">
                  Сохранить
                </IonButton>
              </IonItem>
            </IonList>
          </form>
        </main>
      </IonContent>
    </IonPage>
  );
}
