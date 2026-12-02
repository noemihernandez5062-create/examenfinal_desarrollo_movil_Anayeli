import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import {
  IonBackButton, IonButton, IonButtons, IonCard, IonCardContent, IonCardHeader, IonCardSubtitle, IonCardTitle,
  IonCol, IonContent, IonDatetime, IonDatetimeButton, IonGrid, IonHeader, IonIcon, IonInput, IonItem, IonLabel,
  IonList, IonModal, IonNote, IonRadio, IonRadioGroup, IonRow, IonSelect, IonSelectOption, IonTextarea,
  IonTitle, IonToggle, IonToolbar, NavController, ActionSheetController,
} from '@ionic/angular';

import { InspeccionesService } from '../../core/services/inspecciones.service';
import { CamaraService, CapturaCanceladaError, PermisoCamaraDenegadoError } from '../../core/services/camara.service';
import { UiService } from '../../core/services/ui.service';
import {
  ETIQUETA_SEVERIDAD, Estado, FotoCapturada, Severidad, TipoInspeccion, hoyISO, mensajeDeError,
} from '../../core/models';
import {
  cantidadFotosValidator, fechaNoFuturaValidator, seguimientoPosteriorValidator,
} from '../../core/validators/inspeccion.validators';

const MAX_FOTOS = 3;

@Component({
  selector: 'app-inspeccion-form',
  templateUrl: './inspeccion-form.page.html',
  styleUrls: ['./inspeccion-form.page.scss'],
  imports: [
    ReactiveFormsModule, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonContent, IonList,
    IonItem, IonInput, IonSelect, IonSelectOption, IonDatetime, IonDatetimeButton, IonModal, IonRadioGroup,
    IonRadio, IonLabel, IonTextarea, IonToggle, IonButton, IonIcon, IonNote, IonCard, IonCardHeader,
    IonCardTitle, IonCardSubtitle, IonCardContent, IonGrid, IonRow, IonCol,
  ],
})
export class InspeccionFormPage implements OnInit {
  private fb = inject(NonNullableFormBuilder);
  private destroyRef = inject(DestroyRef);
  private service = inject(InspeccionesService);
  private camara = inject(CamaraService);
  private ui = inject(UiService);
  private nav = inject(NavController);
  private actionSheetCtrl = inject(ActionSheetController);

  readonly maxFotos = MAX_FOTOS;
  readonly severidades = Object.entries(ETIQUETA_SEVERIDAD) as [Severidad, string][];
  readonly hoy = hoyISO();

  readonly tipos = signal<TipoInspeccion[]>([]);
  readonly fotos = signal<FotoCapturada[]>([]);
  readonly esNoConforme = signal(false);
  readonly requiereSeguimiento = signal(false);
  readonly minimoFotos = signal(1);
  readonly guardando = signal(false);

  /** Formulario reactivo tipado (Typed Reactive Forms). */
  readonly form = this.fb.group(
    {
      sitio: this.fb.control('', [Validators.required, Validators.minLength(5), Validators.maxLength(60)]),
      tipoId: this.fb.control<number | null>(null, Validators.required),
      fecha: this.fb.control(this.hoy, [Validators.required, fechaNoFuturaValidator]),
      estado: this.fb.control<Estado | null>(null, Validators.required),
      severidad: this.fb.control<Severidad | null>(null),
      observaciones: this.fb.control(''),
      requiereSeguimiento: this.fb.control(false),
      fechaSeguimiento: this.fb.control<string | null>(null),
      fotos: this.fb.control<FotoCapturada[]>([], cantidadFotosValidator(1, MAX_FOTOS)),
    },
    { validators: seguimientoPosteriorValidator }
  );

  ngOnInit(): void {
    this.configurarValidacionDinamica();
    void this.cargarTipos();
  }

  /** Validación condicional: agrega/quita validadores según el estado, la severidad y el seguimiento. */
  private configurarValidacionDinamica(): void {
    const { estado, severidad, observaciones, requiereSeguimiento, fechaSeguimiento, fotos } = this.form.controls;

    estado.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((valor) => {
      const noConforme = valor === 'NO_CONFORME';
      this.esNoConforme.set(noConforme);

      if (noConforme) {
        severidad.setValidators(Validators.required);
        observaciones.setValidators([Validators.required, Validators.minLength(20)]);
      } else {
        severidad.clearValidators();
        severidad.reset(null);
        observaciones.clearValidators();
      }
      severidad.updateValueAndValidity();
      observaciones.updateValueAndValidity();
    });

    // Severidad Crítica exige como mínimo 2 fotografías.
    severidad.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((valor) => {
      const minimo = valor === 'CRITICA' ? 2 : 1;
      this.minimoFotos.set(minimo);
      fotos.setValidators(cantidadFotosValidator(minimo, MAX_FOTOS));
      fotos.updateValueAndValidity();
    });

    requiereSeguimiento.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((activo) => {
      this.requiereSeguimiento.set(activo);
      if (activo) {
        fechaSeguimiento.setValidators(Validators.required);
        if (!fechaSeguimiento.value) fechaSeguimiento.setValue(this.diaSiguiente(this.form.controls.fecha.value));
      } else {
        fechaSeguimiento.clearValidators();
        fechaSeguimiento.reset(null);
      }
      fechaSeguimiento.updateValueAndValidity();
    });
  }

  private async cargarTipos(): Promise<void> {
    try {
      this.tipos.set(await firstValueFrom(this.service.tipos()));
    } catch (err) {
      await this.ui.error(mensajeDeError(err, 'No se pudo cargar el catálogo de tipos'));
    }
  }

  /** Mostrar errores solo si el control fue tocado o modificado. */
  mostrarError(control: AbstractControl): boolean {
    return control.invalid && (control.touched || control.dirty);
  }

  get errorSeguimiento(): boolean {
    const c = this.form.controls.fechaSeguimiento;
    return this.form.hasError('seguimientoNoPosterior') && (c.touched || c.dirty);
  }

  /* ---------- Fotografías ---------- */

  /** Pregunta el origen de la imagen: cámara o galería. */
  async agregarFoto(): Promise<void> {
    if (this.fotos().length >= MAX_FOTOS) {
      await this.ui.error(`Solo puedes adjuntar hasta ${MAX_FOTOS} fotografías`);
      return;
    }
    const sheet = await this.actionSheetCtrl.create({
      header: 'Agregar evidencia',
      buttons: [
        { text: 'Tomar foto', icon: 'camera', handler: () => void this.obtenerFotos('camara') },
        { text: 'Elegir de galería', icon: 'images', handler: () => void this.obtenerFotos('galeria') },
        { text: 'Cancelar', icon: 'close', role: 'cancel' },
      ],
    });
    await sheet.present();
  }

  private async obtenerFotos(origen: 'camara' | 'galeria'): Promise<void> {
    const disponibles = MAX_FOTOS - this.fotos().length;
    try {
      const nuevas = origen === 'camara'
        ? [await this.camara.tomarFoto()]
        : await this.camara.elegirDeGaleria(disponibles);
      if (!nuevas.length) return;
      this.actualizarFotos([...this.fotos(), ...nuevas].slice(0, MAX_FOTOS));
    } catch (e) {
      if (e instanceof CapturaCanceladaError) return;
      if (e instanceof PermisoCamaraDenegadoError) {
        await this.ui.aviso(
          'Permiso de cámara denegado',
          'InspectaApp necesita la cámara para adjuntar evidencia. Habilítala en Ajustes > Aplicaciones > InspectaApp > Permisos y vuelve a intentarlo.'
        );
        return;
      }
      await this.ui.error(origen === 'camara' ? 'No se pudo tomar la fotografía' : 'No se pudo cargar la imagen de la galería');
    }
  }

  eliminarFoto(indice: number): void {
    this.actualizarFotos(this.fotos().filter((_, i) => i !== indice));
  }

  private actualizarFotos(fotos: FotoCapturada[]): void {
    this.fotos.set(fotos);
    const control = this.form.controls.fotos;
    control.setValue(fotos);
    control.markAsDirty();
    control.markAsTouched();
  }

  /* ---------- Guardar ---------- */

  async guardar(): Promise<void> {
    if (this.form.invalid || this.guardando()) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.guardando.set(true);
    try {
      const creada = await this.ui.conCarga('Guardando inspección...', () =>
        firstValueFrom(
          this.service.crear({
            sitio: v.sitio,
            tipoId: v.tipoId!,
            fecha: v.fecha,
            estado: v.estado!,
            severidad: v.estado === 'NO_CONFORME' ? v.severidad : null,
            observaciones: v.observaciones,
            requiereSeguimiento: v.requiereSeguimiento,
            fechaSeguimiento: v.requiereSeguimiento ? v.fechaSeguimiento : null,
            fotos: v.fotos,
          })
        )
      );
      await this.ui.exito(`Inspección ${creada.codigo} registrada correctamente`, 4000);
      await this.nav.navigateBack('/inspecciones');
    } catch (err) {
      await this.ui.error(mensajeDeError(err, 'No se pudo guardar la inspección'));
    } finally {
      this.guardando.set(false);
    }
  }

  private diaSiguiente(fecha: string): string {
    const [a, m, d] = fecha.slice(0, 10).split('-').map(Number);
    const sig = new Date(a, m - 1, d + 1);
    return `${sig.getFullYear()}-${String(sig.getMonth() + 1).padStart(2, '0')}-${String(sig.getDate()).padStart(2, '0')}`;
  }
}
