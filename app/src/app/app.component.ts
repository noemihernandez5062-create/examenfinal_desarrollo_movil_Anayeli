import { Component } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  add, alertCircle, businessOutline, calendarOutline, camera, checkmarkCircle, checkmarkDoneOutline,
  clipboardOutline, close, closeCircle, documentTextOutline, imageOutline, images, layersOutline, logInOutline,
  logOutOutline, personAddOutline, personCircle, personCircleOutline, pricetagOutline, saveOutline, shieldCheckmark,
  timeOutline, trash, trashOutline, warningOutline,
} from 'ionicons/icons';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent {
  constructor() {
    // Con componentes standalone los íconos se registran explícitamente.
    addIcons({
      add, alertCircle, businessOutline, calendarOutline, camera, checkmarkCircle, checkmarkDoneOutline,
      clipboardOutline, close, closeCircle, documentTextOutline, imageOutline, images, layersOutline, logInOutline,
      logOutOutline, personAddOutline, personCircle, personCircleOutline, pricetagOutline, saveOutline, shieldCheckmark,
      timeOutline, trash, trashOutline, warningOutline,
    });
  }
}
