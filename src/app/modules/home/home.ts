import { Component, inject, OnInit, ChangeDetectorRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { TurnosService, Turno } from '../../services/turnos.service';
import { Subject } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-home',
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

<form (ngSubmit)="agregarTurno()" style="position: relative;">
  <!-- Fecha -->
  <input 
    type="date" 
    [(ngModel)]="fechaSeleccionada" 
    name="fecha" 
    (change)="cargarHorariosDisponibles()" 
    required 
  />

  <!-- Hora -->
  <select [(ngModel)]="horaSeleccionada" name="hora" required>
    <option value="" disabled>Hora</option>
    <option 
      *ngFor="let h of horariosEstado" 
      [value]="h.hora" 
      [disabled]="h.ocupado"
      [ngStyle]="{'color': h.ocupado ? 'red' : 'green'}"
    >
      {{ h.hora }} {{ h.ocupado ? '(ocupado)' : '(disponible)' }}
    </option>
  </select>

  <!-- Cédula -->
  <input 
    type="number" 
    [(ngModel)]="cedulaPaciente" 
    name="cedula" 
    placeholder="Cédula del paciente" 
    (input)="validarCedulaInput(); onCedulaInput()" 
    [class.error]="cedulaInvalida" 
    required 
  />

  <!-- Dropdown de coincidencias por cédula -->
  <div *ngIf="mostrarDropdown" class="dropdown-cedula">
    <div 
      class="dropdown-item" 
      *ngFor="let paciente of coincidenciasPaciente"
      (click)="seleccionarPaciente(paciente)"
    >
      {{ paciente.cedula }} - {{ paciente.nombre }} {{ paciente.apellido }}
    </div>
  </div>

  <!-- Nombre -->
  <input 
    type="text" 
    [(ngModel)]="nombrePaciente" 
    name="nombre" 
    placeholder="Nombre del paciente" 
    (input)="soloLetras($event, 'nombre')" 
    [class.error]="nombreInvalido" 
    required 
  />

  <!-- Apellido -->
  <input 
    type="text" 
    [(ngModel)]="apellidoPaciente" 
    name="apellido" 
    placeholder="Apellido del paciente" 
    (input)="soloLetras($event, 'apellido')" 
    [class.error]="apellidoInvalido" 
    required 
  />

  <!-- Monto -->
  <input 
    type="number" 
    [(ngModel)]="montoPagado" 
    name="monto" 
    placeholder="Monto pagado / a pagar" 
    (input)="soloNumeros($event)" 
  />

  <!-- Descripción -->
  <textarea 
    [(ngModel)]="descripcionTurno" 
    name="descripcion" 
    placeholder="Descripción Tratamiento"
  ></textarea>

  <!-- Botones -->
  <button type="submit">Agregar</button>
  <button type="button" (click)="irABuscarTurno()">Buscar/Cancelar</button>

  <!-- Mensaje éxito -->
  <div *ngIf="mensajeExito" class="toast-exito">
    {{ mensajeExito }}
  </div>
</form>


<div class="filtro-turnos-wrapper">
  <label class="switch">
    <input type="checkbox" [(ngModel)]="filtroHoy" (change)="aplicarFiltro()">
    <span class="slider"></span>
  </label>
  <span class="filtro-badge" [ngClass]="filtroHoy ? 'hoy' : 'todos'">
    {{ filtroHoy ? 'Mostrando solo los turnos de HOY' : 'Mostrando TODOS los turnos' }}
  </span>
</div>



<br>
<div class="table-wrapper">
<table>
  <thead>
  <tr>
    <th>
      <i class="fa-solid fa-id-card"></i><br>
      Cédula
    </th>
    <th>
      <i class="fa-solid fa-user"></i><br>
      Paciente
    </th>
    <th>
      <i class="fa-solid fa-calendar-days"></i><br>
      Fecha / Hora
    </th>
    <th>
      <i class="fa-solid fa-check-double"></i><br>
      Asistió
    </th>
    <th>
      <i class="fa-solid fa-hand-holding-dollar"></i><br>
      Pagó
    </th>
    <th>
      <i class="fa-solid fa-money-bill-wave"></i><br>
      Monto
    </th>
    <th>
      <i class="fa-solid fa-file-lines"></i><br>
      Descripción
    </th>
  </tr>
</thead>

  <tbody>
    <tr *ngFor="let turno of turnosAMostrar">
      <td data-label="Cédula">{{ turno.cedula }}</td>
      <td data-label="Paciente">{{ turno.nombre }} {{ turno.apellido }}</td>
      <td data-label="Fecha">{{ turno.fecha | date:"dd/MM/yyyy 'a las' HH:mm":"local" }} Hs</td>
      <td data-label="Asistió">
        <input
          type="checkbox"
          [checked]="turno.asiste"
          [disabled]="turno.asiste"
          (change)="confirmarCambio(turno, 'asiste')"
        />
      </td>
      <td data-label="Pagó">
        <input
          type="checkbox"
          [checked]="turno.paga"
          [disabled]="turno.paga"
          (change)="confirmarCambio(turno, 'paga')"
        />
      </td>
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



    </tr>
  </tbody>
</table>
</div>

<p *ngIf="finalizado" class="no-turnos">No hay más turnos para mostrar.</p>

<button class="scroll-top-btn" (click)="scrollToTop()" [class.show]="mostrarScrollTop">↑</button>

<footer class="footer">
  <div>
    <img src="assets/logo.png" alt="Catacody Logo" />
    <p>© 2025 Catacody - Clínica Dental</p>
  </div>
</footer>
`
})
export class HomeComponent implements OnInit {
  cedulaPaciente: number | null = null;
  nombrePaciente = '';
  apellidoPaciente = '';
  fechaSeleccionada = '';
  horaSeleccionada = '';
  descripcionTurno = '';
  montoPagado: number | null = null;

  turnosAMostrar: Turno[] = [];
  mensajeExito: string | null = null;

  menuOpen = false;
  mostrarScrollTop = false;
  cedulaInvalida = false;
  nombreInvalido = false;
  apellidoInvalido = false;

  page = 0;
  pageSize = 10;
  finalizado = false;
  filtroHoy = true;

  private turnosService = inject(TurnosService);
  private cdr = inject(ChangeDetectorRef);
  private cedulaInput$ = new Subject<void>();
  private router = inject(Router);

  coincidenciasPaciente: { cedula: number, nombre: string, apellido: string }[] = [];
  mostrarDropdown = false;

  // NUEVOS FLAGS
  cargando = false; // evita llamadas concurrentes
  private intentoAutoCarga = 0; // evita loops infinitos en auto-carga

  ngOnInit() {
    this.cedulaInput$.pipe(debounceTime(300)).subscribe(() => this.autocompletarPacientePorApi());
    this.cargarMasTurnos();
  }

  irABuscarTurno() { this.router.navigate(['/buscar-turno']); }
  toggleMenu() { this.menuOpen = !this.menuOpen; }

  @HostListener('window:scroll')
  onScroll() {
    const position = window.innerHeight + window.scrollY;
    const height = document.body.scrollHeight;

    // disparar si estamos cerca del final (margen: 200px)
    if (position >= height - 200) {
      this.cargarMasTurnos();
    }

    // Si el contenido es menor que la altura visible (pantallas grandes), intentar cargar más
    if (height <= window.innerHeight) {
      this.cargarMasTurnos();
    }

    this.mostrarScrollTop = window.scrollY > 600;
  }

  scrollToTop() { window.scrollTo({ top: 0, behavior: 'smooth' }); }

  aplicarFiltro() { this.page = 0; this.turnosAMostrar = []; this.finalizado = false; this.intentoAutoCarga = 0; this.cargarMasTurnos(); }

  cargarMasTurnos() {
    // si ya finalizó o ya está cargando, no hacemos nada
    if (this.finalizado) return;
    if (this.cargando) return;

    this.cargando = true;
    this.turnosService.obtenerTurnos(this.page, this.pageSize, this.filtroHoy).subscribe({
      next: data => {
        const nuevos = data.filter(t => !this.turnosAMostrar.some(e => e.id === t.id));
        this.turnosAMostrar = [...this.turnosAMostrar, ...nuevos];
        if (data.length < this.pageSize) this.finalizado = true;
        this.page++;
        this.cdr.detectChanges();

        this.cargando = false;

        // Si después de renderizar la página sigue sin llenar la ventana, auto-cargamos
        // pero con un tope de intentos para evitar loop infinito (ej: datos repetidos o problema en API)
        setTimeout(() => {
          const height = document.body.scrollHeight;
          if (!this.finalizado && height <= window.innerHeight && this.intentoAutoCarga < 5) {
            this.intentoAutoCarga++;
            this.cargarMasTurnos();
          } else {
            // reset intento si ya hay scroll o finalizado
            this.intentoAutoCarga = 0;
          }
        }, 60);
      },
      error: err => {
        console.error(err);
        this.cargando = false;
      }
    });
  }

  agregarTurno() {
    this.nombreInvalido = !this.nombrePaciente;
    this.apellidoInvalido = !this.apellidoPaciente;
    this.cedulaInvalida = !this.cedulaPaciente;
    if (this.nombreInvalido || this.apellidoInvalido || this.cedulaInvalida) return;
    if (!this.validarCedulaUruguaya(this.cedulaPaciente!)) { alert('Cédula uruguaya inválida'); return; }

    const fechaCompleta = `${this.fechaSeleccionada} ${this.horaSeleccionada}:00`;
    const nuevoTurno: Turno = {
      cedula: this.cedulaPaciente!,
      nombre: this.nombrePaciente,
      apellido: this.apellidoPaciente,
      fecha: fechaCompleta,
      descripcion: this.descripcionTurno,
      monto: this.montoPagado || 0,
      asiste: false,
      paga: false
    };

    this.turnosService.agregarTurno(nuevoTurno).subscribe({
      next: resp => {
        this.turnosAMostrar.unshift({ id: resp.id, ...nuevoTurno });
        this.limpiarFormulario();
        this.cdr.detectChanges();
        this.mostrarMensajeExito('Turno agregado con éxito');
        this.cargarHorariosDisponibles();
      },
      error: err => console.error(err)
    });
  }

  mostrarMensajeExito(texto: string) { this.mensajeExito = texto; setTimeout(() => { this.mensajeExito = null; this.cdr.detectChanges(); }, 3000); }

  onCedulaInput() { this.cedulaInput$.next(); }

  autocompletarPacientePorApi() {
    if (!this.cedulaPaciente || this.cedulaPaciente.toString().length < 2) { this.coincidenciasPaciente = []; this.mostrarDropdown = false; return; }
    this.turnosService.buscarPacientesPorCedula(this.cedulaPaciente.toString()).subscribe({
      next: data => { this.coincidenciasPaciente = data || []; this.mostrarDropdown = this.coincidenciasPaciente.length > 0; this.cdr.detectChanges(); },
      error: err => console.error(err)
    });
  }

  seleccionarPaciente(paciente: { cedula: number, nombre: string, apellido: string }) {
    this.cedulaPaciente = paciente.cedula;
    this.nombrePaciente = paciente.nombre;
    this.apellidoPaciente = paciente.apellido;
    this.mostrarDropdown = false;
  }

  soloLetras(event: any, campo: 'nombre' | 'apellido') {
    const filtrado = event.target.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ ]/g, '');
    if (campo === 'nombre') this.nombrePaciente = filtrado;
    else this.apellidoPaciente = filtrado;
  }

  soloNumeros(event: any) { const valor = event.target.value; this.montoPagado = valor ? parseFloat(valor.replace(/[^0-9.]/g, '')) : null; }

  validarCedulaInput() { this.cedulaInvalida = !this.validarCedulaUruguaya(this.cedulaPaciente!); }

  validarCedulaUruguaya(cedula: number): boolean {
    const str = cedula.toString().padStart(8, '0');
    if (!/^\d{7,8}$/.test(str)) return false;
    const pesos = [2, 9, 8, 7, 6, 3, 4, 1];
    const numeros = str.split('').map(Number);
    let suma = 0;
    for (let i = 0; i < numeros.length; i++) suma += numeros[i] * pesos[i];
    return suma % 10 === 0;
  }

  limpiarFormulario() {
    this.cedulaPaciente = null;
    this.nombrePaciente = '';
    this.apellidoPaciente = '';
    this.fechaSeleccionada = '';
    this.horaSeleccionada = '';
    this.descripcionTurno = '';
    this.montoPagado = null;
    this.cedulaInvalida = false;
  }

  confirmarCambio(turno: Turno, tipo: 'asiste' | 'paga') {
    if (!turno.id || (tipo === 'asiste' && turno.asiste) || (tipo === 'paga' && turno.paga)) return;
    if (!confirm(`¿Desea actualizar ${tipo === 'asiste' ? 'la asistencia' : 'el pago'} del paciente ${turno.nombre} ${turno.apellido}?`)) return;
    const asiste = tipo === 'asiste' ? true : turno.asiste ?? false;
    const paga = tipo === 'paga' ? true : turno.paga ?? false;
    this.turnosService.actualizarAsistenciaYPago(turno.id, asiste, paga).subscribe({
      next: () => { turno.asiste = asiste; turno.paga = paga; this.cdr.detectChanges(); alert('Cita actualizada'); },
      error: err => console.error(err)
    });
  }

  horariosEstado: { hora: string, ocupado: boolean }[] = [];

  cargarHorariosDisponibles() {
    if (!this.fechaSeleccionada) return;
    this.turnosService.obtenerHorarios(this.fechaSeleccionada).subscribe({
      next: horarios => {
        this.horariosEstado = horarios;

        // Seleccionar automáticamente la primera hora disponible
        const primeraDisponible = horarios.find(h => !h.ocupado);
        this.horaSeleccionada = primeraDisponible ? primeraDisponible.hora : '';

        setTimeout(() => {
          const select: HTMLSelectElement | null = document.querySelector('select[name="hora"]');
          if (select) select.focus();
        }, 0);

      },
      error: err => console.error(err)
    });
  }

  // método que actualiza en el servidor (lo dejamos como helper, aunque usamos guardarMontoDescripcion)
  actualizarMontoDescripcion(turno: Turno) {
    if (!turno.id) return;
    this.turnosService.actualizarMontoDescripcion(turno.id, turno.monto || 0, turno.descripcion || '').subscribe({
      next: () => {
        console.log("Monto/Descripción actualizados para turno", turno.id);
      },
      error: err => {
        console.error("Error actualizando monto/descripcion:", err);
        alert("No se pudo actualizar los datos.");
      }
    });
  }

  // edición inline
  editandoMonto: { [id: number]: boolean } = {};
  editandoDescripcion: { [id: number]: boolean } = {};

  activarEdicionMonto(id: number) {
    this.editandoMonto[id] = true;
    // esperar a que angular renderice el input y focus
    setTimeout(() => {
      const el = document.getElementById(`monto-${id}`) as HTMLInputElement | null;
      if (el) {
        el.focus();
        try { el.select(); } catch (e) { /* algunos navegadores */ }
      }
    }, 0);
  }

  activarEdicionDescripcion(id: number) {
    this.editandoDescripcion[id] = true;
    setTimeout(() => {
      const el = document.getElementById(`desc-${id}`) as HTMLInputElement | null;
      if (el) {
        el.focus();
        try { el.select(); } catch (e) { /* algunos navegadores */ }
      }
    }, 0);
  }

  guardarMontoDescripcion(turno: Turno) {
    // cerramos ambos editores por seguridad
    if (turno.id) {
      this.editandoMonto[turno.id!] = false;
      this.editandoDescripcion[turno.id!] = false;
      this.actualizarMontoDescripcion(turno);
    }
  }

  logout() { localStorage.removeItem('token'); this.router.navigate(['/']); }
}
