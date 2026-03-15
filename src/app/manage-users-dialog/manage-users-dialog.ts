import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogModule, MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { UsuarioService } from '../services/usuario.service';
import { Usuario } from '../models/usuario.model';
import { Organizacion } from '../models/organizacion.model';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-manage-users-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatSelectModule,
    MatFormFieldModule,
    FormsModule
  ],
  templateUrl: './manage-users-dialog.html',
  styleUrls: ['./manage-users-dialog.css']
})
export class ManageUsersDialog implements OnInit {
  allUsers: Usuario[] = [];
  usersInOrg: Usuario[] = [];
  availableUsers: Usuario[] = [];
  selectedUserToAdd: string = '';
  loading = false;

  constructor(
    public dialogRef: MatDialogRef<ManageUsersDialog>,
    @Inject(MAT_DIALOG_DATA) public org: Organizacion,
    private usuarioService: UsuarioService
  ) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading = true;
    this.usuarioService.getUsuarios().subscribe({
      next: (users) => {
        this.allUsers = users;
        this.filterUsers();
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  filterUsers(): void {
    // Usuarios que ya pertenecen a esta organización
    this.usersInOrg = this.allUsers.filter(u => {
      const orgId = typeof u.organizacion === 'string' ? u.organizacion : u.organizacion?._id;
      return orgId === this.org._id;
    });

    // Usuarios que no pertenecen a esta organización
    this.availableUsers = this.allUsers.filter(u => {
      const orgId = typeof u.organizacion === 'string' ? u.organizacion : u.organizacion?._id;
      return orgId !== this.org._id;
    });
  }

  addUser(): void {
    if (!this.selectedUserToAdd) return;

    const user = this.allUsers.find(u => u._id === this.selectedUserToAdd);
    if (user) {
      this.loading = true;
      // Actualizamos el usuario para que pertenezca a esta organización
      this.usuarioService.updateUsuario(
        user._id,
        user.name,
        user.email,
        '', // Password no se cambia
        this.org._id
      ).subscribe({
        next: () => {
          this.selectedUserToAdd = '';
          this.loadUsers();
        },
        error: () => (this.loading = false)
      });
    }
  }

  removeUser(user: Usuario): void {
    this.loading = true;
    // Quitamos la organización al usuario (ponemos string vacío o similar según API)
    this.usuarioService.updateUsuario(
      user._id,
      user.name,
      user.email,
      '',
      '' // Sin organización
    ).subscribe({
      next: () => this.loadUsers(),
      error: () => (this.loading = false)
    });
  }

  close(): void {
    this.dialogRef.close(true);
  }
}
