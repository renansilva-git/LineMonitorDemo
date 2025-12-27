USE LineMonitorDemo;
GO

CREATE TABLE dbo.Car (
    model      VARCHAR(30) NOT NULL PRIMARY KEY,
    status     VARCHAR(3)  NOT NULL CHECK (status IN ('OK','NOK')),
    qtd        INT         NOT NULL DEFAULT 0,
    updatedAt  DATETIME2   NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE TABLE dbo.Tacto (
    tacto      VARCHAR(10) NOT NULL PRIMARY KEY,
    line       VARCHAR(10) NOT NULL CHECK (line IN ('TRIM','CHASSIS','FINAL')),
    car        VARCHAR(30) NOT NULL,
    lineStop   BIT         NOT NULL,
    workStatus VARCHAR(12) NOT NULL CHECK (workStatus IN ('RUNNING','INCOMPLETE','OK','NOK')),
    updatedAt  DATETIME2   NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_Tacto_Car FOREIGN KEY (car) REFERENCES dbo.Car(model)
);

CREATE TABLE dbo.Details (
    id          INT IDENTITY(1,1) PRIMARY KEY,
    model       VARCHAR(30) NOT NULL,
    tightenning VARCHAR(40) NOT NULL,
    status      VARCHAR(3)  NOT NULL CHECK (status IN ('OK','NOK')),
    createdAt   DATETIME2   NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_Details_Car FOREIGN KEY (model) REFERENCES dbo.Car(model)
);

CREATE INDEX IX_Tacto_Line ON dbo.Tacto(line);
CREATE INDEX IX_Tacto_UpdatedAt ON dbo.Tacto(updatedAt);
CREATE INDEX IX_Details_Model ON dbo.Details(model);
GO
