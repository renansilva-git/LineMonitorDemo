# LineMonitorDemo (React + .NET API + SQL Server)

## Requisitos
- Node.js (para o front)
- .NET SDK (para a API)
- SQL Server Express + SSMS

## 1) Banco de dados
Abra o SSMS e rode nesta ordem:
1. db/01_create_database.sql
2. db/02_create_tables.sql
3. db/03_seed_demo.sql

## 2) API (ASP.NET Core + SignalR)
Entre na pasta:
cd api

Crie `appsettings.Development.json`:
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=localhost\\SQLEXPRESS;Database=LineMonitorDemo;Trusted_Connection=True;TrustServerCertificate=True"
  }
}

Rode:
dotnet restore
dotnet run

A API sobe em algo como:
http://localhost:7270

## 3) Front (React + Vite)
Entre na pasta:
cd web

Instale e rode:
npm install
npm run dev

Abra:
http://localhost:5173

## 4) Teste de atualização em tempo real (SignalR)
No SSMS rode updates na tabela dbo.Tacto ou dbo.Car e veja a tela atualizar.
