import { Component, OnInit, ChangeDetectorRef, inject, HostListener } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { Subject } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { TurnosService, Turno } from '../../services/turnos.service';

@Component({
  selector: 'app-gestionar-turnos',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, DatePipe],
  template: `

<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" /> <!-- iconos thead -->


<header class="navbar">
  <h1 class="logo">Clínica Dental</h1>
  <button (click)="logout()" class="logout-btn desktop-only">Cerrar sesión</button>
  <div class="mobile-menu mobile-only">
    <button class="menu-btn" (click)="toggleMenu()">☰</button>
    <div class="menu-dropdown" [class.open]="menuOpen">
      <button (click)="logout()" class="logout-btn">Cerrar sesión</button>
    </div>
  </div>
</header>

<div class="contenido-turnos">
  <h2>Gestión de Turnos</h2>
  <button (click)="volverAHome()">Volver al Home</button>

 <div class="busqueda-linea">
  <!-- Búsqueda por paciente -->
  <div class="busqueda-paciente">
    <input
      type="text"
      [(ngModel)]="busquedaPaciente"
      name="busqueda"
      placeholder="Buscar por cédula o nombre"
      (input)="onBuscarPacienteInput()"
      (focus)="limpiarFecha()"
    />
    <div *ngIf="mostrarDropdownBusqueda" class="dropdown-cedula">
      <div 
        *ngFor="let paciente of coincidenciasBusqueda" 
        (click)="seleccionarPacienteBusqueda(paciente)"
        class="dropdown-item"
      >
        {{ paciente.cedula }} - {{ paciente.nombre }} {{ paciente.apellido }}
      </div>
    </div>
  </div>

  <!-- Búsqueda por fecha -->
  <div class="busqueda-fecha">
    <input 
      type="date" 
      [(ngModel)]="fechaSeleccionada" 
      (focus)="limpiarBusquedaPaciente()" 
      (change)="buscarPorFecha()" 
    />
  </div>
</div>

  <!-- Resumen búsqueda (solo paciente) -->
<div *ngIf="resumenBusqueda" class="resumen-cards">
  <div class="resumen-card total">
    <i class="fa-solid fa-calendar-days"></i>
    <span>Total citas: {{ resumenBusqueda.total }}</span>
  </div>
  <div class="resumen-card asistio">
    <i class="fa-solid fa-check-circle"></i>
    <span>Asistió: {{ resumenBusqueda.asistio }}</span>
  </div>
  <div class="resumen-card no-asistio">
    <i class="fa-solid fa-circle-xmark"></i>
    <span>No asistió: {{ resumenBusqueda.noAsistio }}</span>
  </div>
  <div class="resumen-card pago">
    <i class="fa-solid fa-money-bill-wave"></i>
    <span>Pagó: {{ resumenBusqueda.pago }}</span>
  </div>
  <div class="resumen-card no-pago">
    <i class="fa-solid fa-ban"></i>
    <span>No pagó: {{ resumenBusqueda.noPago }}</span>
  </div>
</div>


  <!-- Tabla unificada -->
  <div class="table-wrapper" *ngIf="turnos.length > 0">
    <table>
      <thead>
  <tr>
    <th><i class="fa-solid fa-calendar-days"></i> Fecha</th>
    <th><i class="fa-solid fa-clock"></i> Hora</th>
    <th><i class="fa-solid fa-user"></i> Paciente</th>
    <th><i class="fa-solid fa-id-card"></i> Cédula</th>
    <th><i class="fa-solid fa-check-double"></i> Asistió</th>
    <th><i class="fa-solid fa-money-bill-wave"></i> Pagó</th>
    <th><i class="fa-solid fa-coins"></i> Monto</th>
    <th><i class="fa-solid fa-note-sticky"></i> Descripción</th>
    <th><i class="fa-solid fa-ban"></i> Cancelado</th>
    <th><i class="fa-solid fa-gear"></i> Acción</th>
  </tr>
</thead>

      <tbody>
        <tr *ngFor="let turno of turnos">
          <td data-label="Fecha">{{ turno.fecha | date:"dd/MM/yyyy" }}</td>
          <td data-label="Hora">{{ turno.fecha | date:"HH:mm" }}</td>
          <td data-label="Paciente">{{ turno.nombre }} {{ turno.apellido }}</td>
          <td data-label="Cédula">{{ turno.cedula }}</td>
          <td data-label="Asistió">{{ turno.asiste ? 'Sí' : 'No' }}</td>
          <td data-label="Pagó">{{ turno.paga ? 'Sí' : 'No' }}</td>
          <td data-label="Monto" 
    class="celda-editable" 
    (click)="activarEdicionMonto(turno.id!)"
    [class.editando]="editandoMonto[turno.id!]">
  <ng-container *ngIf="!editandoMonto[turno.id!]">
    {{ turno.monto || 0 }}
  </ng-container>
  <input *ngIf="editandoMonto[turno.id!]"
         type="number"
         [(ngModel)]="turno.monto"
         (blur)="guardarMontoDescripcion(turno)"
         (keyup.enter)="guardarMontoDescripcion(turno)"
         (click)="$event.stopPropagation()" />
</td>

<td data-label="Descripción" 
    class="celda-editable" 
    (click)="activarEdicionDescripcion(turno.id!)"
    [class.editando]="editandoDescripcion[turno.id!]">
  <ng-container *ngIf="!editandoDescripcion[turno.id!]">
    {{ turno.descripcion || 'Sin descripción' }}
  </ng-container>
  <input *ngIf="editandoDescripcion[turno.id!]"
         type="text"
         [(ngModel)]="turno.descripcion"
         (blur)="guardarMontoDescripcion(turno)"
         (keyup.enter)="guardarMontoDescripcion(turno)"
         (click)="$event.stopPropagation()" />
</td>



          <td data-label="Cancelado">{{ turno.cancelado ? 'Sí' : 'No' }}</td>
          <td data-label="Acción">
  <button
    *ngIf="!turno.cancelado && !turno.asiste"
    class="boton-cancelar"
    (click)="cancelarTurno(turno)">
    Cancelar
  </button>
  <span *ngIf="turno.asiste" class="texto-inactivo">Asistió</span>
  <span *ngIf="turno.cancelado && !turno.asiste" class="texto-inactivo">Cancelado</span>
</td>


        </tr>
      </tbody>
    </table>
  </div>

  <p *ngIf="finalizado && turnos.length === 0" class="no-turnos">
  No se encontraron turnos.
</p>
<p *ngIf="finalizado && turnos.length > 0" class="no-turnos">
  No hay más turnos para mostrar.
</p>
</div>

<button class="scroll-top-btn" (click)="scrollToTop()" [class.show]="mostrarScrollTop">↑</button>

<footer class="footer">
  <div>
    <img src="assets/logo.png" alt="Catacody Logo" />
    <p>© 2025 Catacody - Clínica Dental</p>
  </div>
</footer>
`
})
export class BuscarTurnoComponent implements OnInit {
  // Búsqueda por paciente
  busquedaPaciente = '';
  pacienteSeleccionado: { cedula: number; nombre: string; apellido: string } | null = null;
  coincidenciasBusqueda: { cedula: number; nombre: string; apellido: string }[] = [];
  mostrarDropdownBusqueda = false;

  // Búsqueda por fecha
  fechaSeleccionada = '';

  // Resultados
  turnos: Turno[] = [];
  resumenBusqueda: any = null;
  finalizado = false;
  page = 0;
  pageSize = 10;

  // UI
  menuOpen = false;

  private turnosService = inject(TurnosService);
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);
  private busquedaInput$ = new Subject<string>();

  mostrarScrollTop = false;

@HostListener('window:scroll')
onScroll() {
  const scrollPosition = window.scrollY + window.innerHeight;
  const threshold = document.body.scrollHeight - 100; // 100px antes del final
  if (scrollPosition >= threshold && !this.finalizado) {
    this.cargarMasTurnos(this.fechaSeleccionada !== '');
  }

  this.mostrarScrollTop = window.scrollY > 600;
}


scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}


  ngOnInit() {
    this.busquedaInput$.pipe(debounceTime(300)).subscribe(val => {
      this.autocompletarBusquedaPaciente(val);
    });
  }

  volverAHome() { this.router.navigate(['/home']); }
  toggleMenu() { this.menuOpen = !this.menuOpen; }
  logout() { localStorage.removeItem('token'); this.router.navigate(['/']); }

  // ==============================
  // Reset cruzado
  // ==============================
  limpiarBusquedaPaciente() {
    this.busquedaPaciente = '';
    this.pacienteSeleccionado = null;
    this.coincidenciasBusqueda = [];
    this.mostrarDropdownBusqueda = false;
    this.resumenBusqueda = null;
    this.page = 0;
    this.turnos = [];
    this.finalizado = false;
  }

  limpiarFecha() {
    this.fechaSeleccionada = '';
    this.turnos = [];
    this.finalizado = false;
  }

  // ==============================
  // Búsqueda por paciente
  // ==============================
  onBuscarPacienteInput() {
    if (!this.busquedaPaciente.trim()) {
      this.resetResultados();
      return;
    }
    this.limpiarFecha(); // borra fecha si escribe paciente
    this.busquedaInput$.next(this.busquedaPaciente.trim());
  }

  autocompletarBusquedaPaciente(query: string) {
    if (!query || query.length < 2) {
      this.coincidenciasBusqueda = [];
      this.mostrarDropdownBusqueda = false;
      return;
    }

    this.turnosService.buscarTurnos(query, 0, 10).subscribe({
      next: (data) => {
        const únicosPorCedula = data.filter((v, i, a) =>
          a.findIndex(t => t.cedula === v.cedula) === i
        );
        this.coincidenciasBusqueda = únicosPorCedula;
        this.mostrarDropdownBusqueda = únicosPorCedula.length > 0;
        this.cdr.detectChanges();
      },
      error: err => console.error(err)
    });
  }

  seleccionarPacienteBusqueda(paciente: { cedula: number; nombre: string; apellido: string }) {
    this.busquedaPaciente = `${paciente.nombre} ${paciente.apellido}`;
    this.mostrarDropdownBusqueda = false;
    this.pacienteSeleccionado = paciente;
    this.buscarTurnosPaciente();
  }

  buscarTurnosPaciente() {
    if (!this.pacienteSeleccionado) return;
    this.page = 0;
    this.turnos = [];
    this.finalizado = false;
    this.cargarMasTurnos();
  }

  // ==============================
  // Búsqueda por fecha
  // ==============================
  buscarPorFecha() {
    if (!this.fechaSeleccionada) return;
    this.limpiarBusquedaPaciente(); // borra paciente si busca fecha
    this.page = 0;
    this.turnos = [];
    this.finalizado = false;
    this.cargarMasTurnos(true);
  }

  // ==============================
  // Paginado y carga
  // ==============================
  cargarMasTurnos(filtrarPorFecha: boolean = false) {
  if (filtrarPorFecha && this.fechaSeleccionada) {
    this.turnosService.obtenerTurnosRealesPorFecha(this.fechaSeleccionada).subscribe({
      next: data => {
        const start = this.page * this.pageSize;
        const nuevos = data.slice(start, start + this.pageSize)
          .filter(t => !this.turnos.some(e => e.id === t.id));

        this.turnos = [...this.turnos, ...nuevos];

        // Detecta si ya no quedan más
        if (start + this.pageSize >= data.length) this.finalizado = true;
        this.page++;
        this.cdr.detectChanges();
      },
      error: err => console.error(err)
    });
  } else {
    const search = this.pacienteSeleccionado ? this.pacienteSeleccionado.cedula.toString() : this.busquedaPaciente;
    this.turnosService.obtenerTodosTurnos(search, this.page, this.pageSize).subscribe({
      next: data => {
        const nuevos = data.filter(t => !this.turnos.some(e => e.id === t.id));
        this.turnos = [...this.turnos, ...nuevos];

        if (data.length < this.pageSize) this.finalizado = true;

        this.page++;
        this.actualizarResumenBusqueda();
        this.cdr.detectChanges();
      },
      error: err => console.error(err)
    });
  }
}




  actualizarResumenBusqueda() {
    if (!this.turnos.length) { this.resumenBusqueda = null; return; }
    const total = this.turnos.length;
    const asistio = this.turnos.filter(t => t.asiste).length;
    const noAsistio = total - asistio;
    const pago = this.turnos.filter(t => t.paga).length;
    const noPago = total - pago;
    this.resumenBusqueda = { total, asistio, noAsistio, pago, noPago };
  }

  resetResultados() {
    this.turnos = [];
    this.resumenBusqueda = null;
    this.pacienteSeleccionado = null;
    this.finalizado = false;
  }

  // ==============================
  // Cancelar turno
  // ==============================
  cancelarTurno(turno: Turno) {
    if (!turno.id) return;
    if (!confirm(`¿Está seguro que desea cancelar el turno de ${turno.nombre} ${turno.apellido}?`)) return;

    this.turnosService.cancelarTurno(turno.id).subscribe({
      next: resp => {
        alert(resp.message);
        this.turnos = this.turnos.filter(t => t.id !== turno.id);
        this.cdr.detectChanges();
      },
      error: err => console.error(err)
    });
  }

editandoMonto: { [id: number]: boolean } = {};
editandoDescripcion: { [id: number]: boolean } = {};

activarEdicionMonto(id: number) { this.editandoMonto[id] = true; }
activarEdicionDescripcion(id: number) { this.editandoDescripcion[id] = true; }

guardarMontoDescripcion(turno: Turno) {
  this.editandoMonto[turno.id!] = false;
  this.editandoDescripcion[turno.id!] = false;

  this.turnosService.actualizarMontoDescripcion(turno.id!, turno.monto || 0, turno.descripcion || '').subscribe({
    next: () => {
      console.log("Monto/Descripción actualizados");

      // recargar la lista según el filtro activo
      this.page = 0;
      this.turnos = [];
      this.finalizado = false;

      if (this.pacienteSeleccionado) {
        // búsqueda por paciente
        this.cargarMasTurnos();
      } else if (this.fechaSeleccionada) {
        // búsqueda por fecha
        this.cargarMasTurnos(true);
      }
    },
    error: err => {
      console.error("Error actualizando monto/descripcion:", err);
      alert("No se pudo actualizar los datos.");
    }
  });
}

}
