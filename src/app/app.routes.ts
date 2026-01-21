// src/app/app.routes.ts
import { Routes } from '@angular/router';
import { LoginComponent } from './modules/login/login';
import { HomeComponent } from './modules/home/home';
import { BuscarTurnoComponent } from './modules/home/buscar-turno'; 

export const routes: Routes = [
  { path: '', component: LoginComponent },
  { path: 'home', component: HomeComponent },
  { path: 'buscar-turno', component: BuscarTurnoComponent }, 
];
