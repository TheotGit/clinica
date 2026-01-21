import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Turno {
  id?: number;
  cedula: number;
  nombre: string;
  apellido: string;
  fecha: string;
  descripcion: string;
  asiste?: boolean;
  paga?: boolean;
  monto?: number;
  cancelado?: number;
}

@Injectable({
  providedIn: 'root',
})
export class TurnosService {
  private apiUrl = `${environment.apiUrl}/turnos`;

  constructor(private http: HttpClient) {}

  private getAuthHeaders(): { headers: HttpHeaders } {
    const token = localStorage.getItem('token');
    return {
      headers: new HttpHeaders({
        Authorization: token ? `Bearer ${token}` : '',
      }),
    };
  }

 // Obtener turnos con paginación (y opcional filtro de hoy)
obtenerTurnos(page: number = 0, pageSize: number = 10, hoy: boolean = false): Observable<Turno[]> {
  let url = `${this.apiUrl}?page=${page}&pageSize=${pageSize}`;
  if (hoy) {
    url += `&hoy=true`;
  }
  return this.http.get<Turno[]>(url, this.getAuthHeaders());
}


 // Buscar turnos por cédula o nombre/apellido con paginación
buscarTurnos(search: string, page: number = 0, pageSize: number = 10, hoy: boolean = false): Observable<Turno[]> {
  let url = `${this.apiUrl}/buscar?search=${encodeURIComponent(search)}&page=${page}&pageSize=${pageSize}`;
  if (hoy) url += `&hoy=true`;
  return this.http.get<Turno[]>(url, this.getAuthHeaders());
}



  // Agregar nuevo turno
  agregarTurno(turno: Turno): Observable<any> {
    return this.http.post(this.apiUrl, turno, this.getAuthHeaders());
  }

  // Actualizar asistencia y pago
  actualizarAsistenciaYPago(citaId: number, asiste: boolean, paga: boolean): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${citaId}`, { asiste, paga }, this.getAuthHeaders());
  }

  // Buscar pacientes para autocompletar
buscarPacientesPorCedula(cedula: string) {
  return this.http.get<{ cedula: number, nombre: string, apellido: string }[]>(
    `${this.apiUrl}/pacientes/buscar/${cedula}`,
    this.getAuthHeaders()
  );
}

// Obtener todos los horarios de un día, con info de ocupados
obtenerHorarios(fecha: string): Observable<{hora: string, ocupado: boolean}[]> {
  return this.http.get<{hora: string, ocupado: boolean}[]>(
    `${this.apiUrl}/horarios/${fecha}`,
    this.getAuthHeaders()
  );
}

obtenerHorariosOcupados(fecha: string): Observable<{ fecha: string }[]> {
  return this.http.get<{ fecha: string }[]>(`${this.apiUrl}/ocupados/${fecha}`, this.getAuthHeaders());
}

obtenerTurnosPorFecha(fecha: string) {
  return this.http.get<Turno[]>(
    `${this.apiUrl}/horarios/${fecha}`, // o el endpoint que devuelva turnos ocupados
    this.getAuthHeaders()
  );
}

cancelarTurno(turnoId: number): Observable<{ message: string }> {
  return this.http.patch<{ message: string }>(
    `${this.apiUrl}/${turnoId}/cancelar`,
    {},
    this.getAuthHeaders()
  );
}



// Obtener turnos reales de una fecha (para cancelar)
obtenerTurnosRealesPorFecha(fecha: string): Observable<Turno[]> {
  return this.http.get<Turno[]>(
    `${this.apiUrl}/fecha/${fecha}`,
    this.getAuthHeaders()
  );
}

// Obtener todos los turnos para gestión, activos y cancelados
obtenerTodosTurnos(search: string = '', page: number = 0, pageSize: number = 10): Observable<Turno[]> {
  let url = `${this.apiUrl}/todos?page=${page}&pageSize=${pageSize}`;
  if (search) url += `&search=${encodeURIComponent(search)}`;
  return this.http.get<Turno[]>(url, this.getAuthHeaders());
}

actualizarMontoDescripcion(citaId: number, monto: number, descripcion: string): Observable<any> {
  return this.http.patch(
    `${this.apiUrl}/${citaId}/monto-descripcion`,
    { monto, descripcion },
    this.getAuthHeaders()
  );
}


}
