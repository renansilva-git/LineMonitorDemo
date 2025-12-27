using LineMonitorDemo.Api.Data;
using LineMonitorDemo.Api.Hubs;
using LineMonitorDemo.Api.Workers;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddSignalR();

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddScoped<DashboardRepository>();
builder.Services.AddHostedService<DashboardWatcher>();

builder.Services.AddCors(opt =>
{
    opt.AddDefaultPolicy(p => p
        .WithOrigins("http://localhost:5173")
        .AllowAnyHeader()
        .AllowAnyMethod()
        .AllowCredentials());
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors();

// carga inicial via REST
app.MapGet("/api/dashboard", async (DashboardRepository repo) =>
    await repo.GetDashboardAsync()
);

// SignalR
app.MapHub<DashboardHub>("/hubs/dashboard");

app.Run();
