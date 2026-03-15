import { Component, OnInit, signal, ChangeDetectorRef } from '@angular/core';
import { SlicePipe } from '@angular/common';
import { OrganizacionService } from '../services/organizacion.service';
import { Organizacion } from '../models/organizacion.model';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormControl } from '@angular/forms';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog';
import { ManageUsersDialog } from '../manage-users-dialog/manage-users-dialog';
import { MatIconModule } from '@angular/material/icon';


@Component({
  selector: 'app-organizacion-list',
  standalone: true,
  imports: [SlicePipe, ReactiveFormsModule, MatDialogModule, MatIconModule],
  templateUrl: './organizacion-list.html',
  styleUrls: ['./organizacion-list.css'],
})
export class OrganizacionList implements OnInit {
  organizaciones = signal<Organizacion[]>([]);
  organizacionesFiltradas = signal<Organizacion[]>([]);
  searchControl = new FormControl('');
  loading = signal(true);
  errorMsg = '';
  mostrarForm = false;
  organizacionForm!: FormGroup;
  editando = false;
  organizacionEditId: string | null = null;
  expanded: { [key: string]: boolean } = {};
  limite = 10;
  mostrarTodasOrganizaciones = false;

  constructor(
    private api: OrganizacionService, 
    private fb: FormBuilder, 
    private dialog: MatDialog,
    private cdr: ChangeDetectorRef
  ) {
    this.organizacionForm = this.fb.group({
      nombre: ['', Validators.required],
    });

    this.searchControl = new FormControl('');
  }

  //Función: leer
  ngOnInit(): void {
    // Usamos setTimeout para evitar NG0100 en la carga inicial
    setTimeout(() => this.load(), 0);

    this.searchControl.valueChanges.subscribe(value => {
      const term = value?.toLowerCase() ?? '';

      this.organizacionesFiltradas.set(
        this.organizaciones().filter(org =>
          org.name.toLowerCase().includes(term)
        )
      );
    });
  }

  load(): void {
    this.loading.set(true);
    this.errorMsg = '';

    this.api.getOrganizaciones().subscribe({
      next: (res) => {
        this.organizaciones.set(res);
        this.organizacionesFiltradas.set([...res]);
        this.loading.set(false);
        // Forzamos detección extra por si la hidratación bloquea el signal update inicial
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorMsg = 'Error al cargar las organizaciones';
        this.loading.set(false);
        this.cdr.detectChanges();
      },
    });
  }

  //Función: trackBy para optimizar el ngFor
  trackById(_index: number, org: Organizacion): string {
    return org._id;
  }

  //Función: mostrar formulario
  mostrarFormulario(): void {
    this.mostrarForm = true;
  }

  //Función: mostrar más organizaciones
  mostrarMas(): void {
    this.mostrarTodasOrganizaciones = true;
  }

  get organizacionesVisibles(): Organizacion[] {
    const filtradas = this.organizacionesFiltradas();
    if (this.mostrarTodasOrganizaciones) {
      return filtradas;
    }
    return filtradas.slice(0, this.limite);
  }

  //Función: editar organización
  editar(org: Organizacion): void {
    this.mostrarForm = true;
    this.editando = true;
    this.organizacionEditId = org._id;

    this.organizacionForm.patchValue({
      nombre: org.name
    });
  }

  //Función: guardar organización (crear o actualizar)
  guardar(): void {
    if (this.organizacionForm.invalid) return;

    const nombre = this.organizacionForm.value.nombre;

    if (this.editando && this.organizacionEditId) {
      // UPDATE
      this.api.updateOrganizacion(this.organizacionEditId, nombre)
        .subscribe({
          next: () => {
            this.resetForm();
            this.load();
          },
          error: () => {
            this.errorMsg = 'No se ha podido actualizar la organización.';
          }
        });

    } else {
      // CREATE
      this.api.createOrganizacion(nombre)
        .subscribe({
          next: () => {
            this.resetForm();
            this.load();
          },
          error: () => {
            this.errorMsg = 'No se ha podido crear la organización.';
          }
        });
    }
  }

  //estado de expansión para mostrar el nombre completo
  toggleExpand(id: string): void {
    this.expanded[id] = !this.expanded[id];
  }

  //Función: resetear formulario
  resetForm(): void {
    this.mostrarForm = false;
    this.editando = false;
    this.organizacionEditId = null;
    this.organizacionForm.reset();
  }

  //Función: confirmar eliminación
  confirmDelete(id: string, name?: string) {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: name
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.delete(id);
      }
    });
  }

  //Función: abrir gestión de usuarios
  openManageUsers(org: Organizacion): void {
    const dialogRef = this.dialog.open(ManageUsersDialog, {
      width: '600px',
      data: org
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        // Recarregar amb timeout de seguretat
        setTimeout(() => this.load(), 0);
      }
    });
  }

  //Función: eliminar organización
  delete(id: string): void {
    this.errorMsg = '';
    this.loading.set(true);

    this.api.deleteOrganizacion(id).subscribe({
      next: () => {
        this.load();
      },
      error: () => {
        this.errorMsg = 'Error delete';
        this.loading.set(false);
      }
    });
  }
}
