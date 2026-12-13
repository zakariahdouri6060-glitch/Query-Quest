export type DatabaseId = 'aulaclic' | 'EMPRESA1';

export interface TableColumnMeta {
  name: string;
  type: string;
  nullable: boolean;
  key?: 'PK' | 'FK';
  references?: string;
}

export interface TableSchemaMeta {
  database: DatabaseId;
  name: string;
  description: string;
  rowCount: number;
  columns: TableColumnMeta[];
  sampleRows: Record<string, string | number | null>[];
}

export const AULACLIC_INIT_SQL = `
CREATE TABLE oficinas (
  oficinas INT PRIMARY KEY,
  ciudad VARCHAR(30) COLLATE NOCASE NOT NULL,
  region VARCHAR(20) COLLATE NOCASE NOT NULL,
  numemp INT NULL,
  objetivo DECIMAL(10,2) NULL,
  ventas DECIMAL(10,2) NULL
);

CREATE TABLE empleados (
  numemp INT PRIMARY KEY,
  nombre VARCHAR(50) COLLATE NOCASE NOT NULL,
  edad INT NOT NULL,
  oficina INT NULL,
  titulo VARCHAR(30) COLLATE NOCASE NOT NULL,
  contrato DATE NOT NULL,
  jefe INT NULL,
  couta DECIMAL(10,2) NULL,
  ventas DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (oficina) REFERENCES oficinas(oficinas)
);

CREATE TABLE clientes (
  numclie INT PRIMARY KEY,
  nombre VARCHAR(50) COLLATE NOCASE NOT NULL,
  numemp INT NOT NULL,
  limitecredito DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (numemp) REFERENCES empleados(numemp)
);

CREATE TABLE productos (
  idfab VARCHAR(10) COLLATE NOCASE NOT NULL,
  idproducto VARCHAR(15) COLLATE NOCASE NOT NULL,
  descripcion VARCHAR(60) COLLATE NOCASE NOT NULL,
  precio DECIMAL(10,2) NOT NULL,
  existencias INT NOT NULL,
  PRIMARY KEY (idfab, idproducto)
);

CREATE TABLE pedidos (
  codigo INT PRIMARY KEY,
  numpedido INT NOT NULL,
  fechapedido DATE NOT NULL,
  numclie INT NOT NULL,
  numemp INT NOT NULL,
  idfab VARCHAR(10) COLLATE NOCASE NOT NULL,
  idproducto VARCHAR(15) COLLATE NOCASE NOT NULL,
  cant INT NOT NULL,
  importe DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (numclie) REFERENCES clientes(numclie),
  FOREIGN KEY (numemp) REFERENCES empleados(numemp),
  FOREIGN KEY (idfab, idproducto) REFERENCES productos(idfab, idproducto)
);

-- 9 offices
INSERT INTO oficinas VALUES
(11, 'Valencia', 'Este', 106, 575000.00, 692637.00),
(12, 'Alicante', 'Este', 104, 800000.00, 735042.00),
(13, 'Castellón', 'Este', 105, 350000.00, 367911.00),
(21, 'Badajoz', 'Oeste', 108, 725000.00, 835915.00),
(22, 'A Coruña', 'Norte', 107, 300000.00, 186042.00),
(23, 'Madrid', 'Centro', NULL, NULL, NULL),
(24, 'Madrid', 'Centro', NULL, NULL, NULL),
(26, 'Pamplona', 'Norte', NULL, NULL, NULL),
(28, 'Valencia', 'Este', NULL, NULL, NULL);

-- 10 employees (exact column spelling: couta)
INSERT INTO empleados VALUES
(101, 'Antonio Viguer', 45, 12, 'Representante', '1996-10-20', 104, 300000.00, 305000.00),
(102, 'Álvaro Jaumes', 48, 21, 'Representante', '1996-12-10', 108, 350000.00, 474000.00),
(103, 'Juan Rovira', 29, 12, 'Representante', '1997-03-01', 104, 275000.00, 286000.00),
(104, 'José González', 33, 12, 'Director', '1997-05-19', 106, 200000.00, 143000.00),
(105, 'Vicente Pantalla', 37, 13, 'Representante', '1998-02-12', 104, 350000.00, 368000.00),
(106, 'Luis Antonio', 52, 11, 'Director general', '1998-06-14', NULL, 275000.00, 299000.00),
(107, 'Jorge Gutiérrez', 49, 22, 'Representante', '1998-11-14', 108, 300000.00, 186000.00),
(108, 'Ana Bustamante', 62, 21, 'Director ventas', '1999-10-12', 106, 350000.00, 361000.00),
(109, 'María Sunyer', 31, 11, 'Representante', '1999-10-12', 106, 300000.00, 392000.00),
(110, 'Juan Víctor', 41, NULL, 'Representante', '2000-01-13', 104, NULL, 76000.00);

-- 21 clients (2101 to 2124)
INSERT INTO clientes VALUES
(2101, 'Luis García', 106, 65000.00),
(2102, 'Alvaro Rodríguez', 101, 65000.00),
(2103, 'Jaime Llorens', 105, 50000.00),
(2105, 'Antonio Canales', 101, 45000.00),
(2106, 'Juan Suárez', 102, 65000.00),
(2107, 'Julia López', 110, 35000.00),
(2108, 'Roberto Martín', 109, 55000.00),
(2109, 'Alberto Mendoza', 103, 25000.00),
(2111, 'Carlos Vicente', 103, 50000.00),
(2112, 'Javier Gómez', 108, 50000.00),
(2113, 'Berta Sánchez', 104, 20000.00),
(2114, 'Daniel Ortega', 102, 20000.00),
(2115, 'Pedro Jiménez', 101, 20000.00),
(2117, 'Elena Navarro', 106, 35000.00),
(2118, 'Sofía Blanco', 108, 60000.00),
(2119, 'Marcos Ruiz', 109, 25000.00),
(2120, 'Julia Serrano', 102, 50000.00),
(2121, 'Óscar Delgado', 103, 45000.00),
(2122, 'Carmen Torres', 105, 30000.00),
(2123, 'Grupo Fenix', 102, 40000.00),
(2124, 'Nora Castillo', 107, 40000.00);

-- 25 products (aci/41001..rei/2a45c)
INSERT INTO productos VALUES
('aci', '41001', 'Arandela', 58.00, 277),
('aci', '41002', 'Bisagra', 80.00, 167),
('aci', '41003', 'Art T3', 112.00, 207),
('aci', '41004', 'Art T4', 123.00, 139),
('aci', '4100x', 'Junta', 26.00, 37),
('aci', '4100y', 'Extractor', 2888.00, 25),
('aci', '4100z', 'Mont', 2625.00, 28),
('bic', '41003', 'Manivela', 652.00, 3),
('bic', '41089', 'Retén', 225.00, 78),
('bic', '41672', 'Plato', 180.00, 0),
('fea', '112', 'Cubo', 148.00, 115),
('fea', '114', 'Bancada', 243.00, 15),
('imm', '773c', 'Riostra 1/2', 975.00, 28),
('imm', '775c', 'Riostra 1', 1425.00, 5),
('imm', '779c', 'Riostra 2', 1875.00, 9),
('imm', '887h', 'Soporte', 54.00, 223),
('imm', '887p', 'Perno', 250.00, 24),
('imm', '887x', 'Retenedor', 475.00, 32),
('qsa', 'xk47', 'Red', 355.00, 38),
('qsa', 'xk48', 'Red', 134.00, 203),
('qsa', 'xk48a', 'Red', 117.00, 37),
('rei', '2a44g', 'Pas', 350.00, 14),
('rei', '2a44l', 'Bomba', 4500.00, 12),
('rei', '2a44r', 'Bomba', 4500.00, 12),
('rei', '2a45c', 'Válvula', 79.00, 210);

-- 30 orders (including '0000-00-00' dates, > 25000 orders, orders by numemp 105)
INSERT INTO pedidos VALUES
(1, 112961, '2020-12-17', 2117, 106, 'rei', '2a44l', 7, 31500.00),
(2, 112963, '2020-12-17', 2103, 105, 'aci', '41004', 28, 3444.00),
(3, 112968, '2020-10-12', 2102, 101, 'aci', '41004', 34, 4182.00),
(4, 112975, '2020-10-12', 2111, 103, 'rei', '2a44g', 6, 2100.00),
(5, 112979, '2020-10-12', 2114, 102, 'aci', '4100z', 6, 15750.00),
(6, 112983, '2020-12-27', 2103, 105, 'aci', '41004', 6, 738.00),
(7, 112987, '2020-12-31', 2103, 105, 'aci', '4100y', 11, 31768.00),
(8, 112989, '2021-01-03', 2101, 106, 'fea', '114', 6, 1458.00),
(9, 112992, '2020-11-04', 2118, 108, 'aci', '41002', 10, 800.00),
(10, 112993, '2020-01-04', 2106, 102, 'rei', '2a45c', 24, 1896.00),
(11, 112997, '2021-01-08', 2124, 107, 'bic', '41003', 1, 652.00),
(12, 113003, '2021-01-25', 2108, 109, 'imm', '779c', 3, 5625.00),
(13, 113007, '2021-01-08', 2112, 108, 'imm', '773c', 3, 2925.00),
(14, 113012, '2021-01-11', 2111, 105, 'aci', '41003', 35, 3920.00),
(15, 113013, '2021-01-14', 2118, 108, 'bic', '41003', 1, 652.00),
(16, 113024, '2021-01-20', 2114, 108, 'qsa', 'xk47', 20, 7100.00),
(17, 113027, '2021-01-22', 2103, 105, 'aci', '41002', 54, 4320.00),
(18, 113034, '2021-01-29', 2107, 110, 'rei', '2a45c', 8, 632.00),
(19, 113042, '2021-02-02', 2113, 101, 'rei', '2a44r', 5, 22500.00),
(20, 113045, '2021-02-02', 2112, 108, 'rei', '2a44r', 10, 45000.00),
(21, 113048, '2021-02-10', 2120, 102, 'imm', '779c', 2, 3750.00),
(22, 113049, '2021-02-10', 2118, 108, 'qsa', 'xk47', 2, 710.00),
(23, 113051, '2021-02-10', 2118, 108, 'qsa', 'xk47', 4, 1420.00),
(24, 113055, '2021-02-15', 2108, 101, 'aci', '4100x', 6, 156.00),
(25, 113057, '2021-02-18', 2111, 103, 'aci', '4100x', 24, 624.00),
(26, 113058, '2021-02-23', 2108, 109, 'fea', '112', 10, 1480.00),
(27, 113062, '2021-02-24', 2124, 107, 'fea', '114', 10, 2430.00),
(28, 113065, '2021-02-27', 2106, 102, 'qsa', 'xk47', 6, 2130.00),
(29, 113069, '0000-00-00', 2109, 107, 'imm', '775c', 22, 31350.00),
(30, 113070, '0000-00-00', 2101, 106, 'aci', '41001', 10, 580.00);
`;

export const EMPRESA1_INIT_SQL = `
CREATE TABLE EMPRESA (
  id INT PRIMARY KEY,
  nombre VARCHAR(80) COLLATE NOCASE NOT NULL,
  sector VARCHAR(50) COLLATE NOCASE NOT NULL,
  ciudad VARCHAR(50) COLLATE NOCASE NULL
);

CREATE TABLE APLICACION (
  id INT PRIMARY KEY,
  nombre VARCHAR(80) COLLATE NOCASE NOT NULL,
  categoria VARCHAR(40) COLLATE NOCASE NOT NULL,
  version VARCHAR(10) COLLATE NOCASE NOT NULL,
  precio DECIMAL(10,2) NOT NULL
);

CREATE TABLE USUARIO (
  id INT PRIMARY KEY,
  id_empresa INT NOT NULL,
  nombre VARCHAR(80) COLLATE NOCASE NOT NULL,
  rol VARCHAR(30) COLLATE NOCASE NOT NULL,
  alta DATE NOT NULL,
  FOREIGN KEY (id_empresa) REFERENCES EMPRESA(id)
);

CREATE TABLE SUSCRIPCION (
  id INT PRIMARY KEY,
  id_empresa INT NOT NULL,
  id_app INT NOT NULL,
  plan VARCHAR(30) COLLATE NOCASE NOT NULL,
  estado VARCHAR(20) COLLATE NOCASE NOT NULL,
  fecha_inicio DATE NOT NULL,
  fecha_fin DATE NULL,
  FOREIGN KEY (id_empresa) REFERENCES EMPRESA(id),
  FOREIGN KEY (id_app) REFERENCES APLICACION(id)
);

CREATE TABLE LOG (
  id INT PRIMARY KEY,
  id_usuario INT NOT NULL,
  id_app INT NOT NULL,
  evento VARCHAR(80) COLLATE NOCASE NOT NULL,
  ts TIMESTAMP NOT NULL,
  FOREIGN KEY (id_usuario) REFERENCES USUARIO(id),
  FOREIGN KEY (id_app) REFERENCES APLICACION(id)
);

INSERT INTO EMPRESA VALUES
(1,'AlphaTech','Tecnología','Madrid'),
(2,'BetaSoft','Servicios',NULL),
(3,'Cloudify','Tecnología','València'),
(4,'DataWorks','Consultoría','Alicante'),
(5,'EcoGreen','Energía','Madrid');

INSERT INTO APLICACION VALUES
(1,'TaskFlow','Productividad','3.1',12.00),
(2,'SalesPro','Ventas','2.5',25.00),
(3,'SecureBox','Seguridad','1.9',30.00),
(4,'TimeTrack','Productividad','3.0',10.00),
(5,'BugHunt','Desarrollo','2.1',0.00),
(6,'Board360','Productividad','3.2',18.00);

INSERT INTO USUARIO VALUES
(1,1,'Ana','Administrador','2024-02-10'),
(2,1,'Luis','Editor','2023-11-05'),
(3,2,'Marta','Administrador','2024-03-01'),
(4,2,'Ivan','Viewer','2024-06-15'),
(5,3,'Noa','Administrador','2025-01-20'),
(6,3,'Hugo','Editor','2023-12-10'),
(7,3,'Aina','Viewer','2025-03-12'),
(8,4,'Pau','Editor','2024-04-05'),
(9,4,'Lia','Viewer','2024-05-18'),
(10,5,'Eric','Administrador','2024-01-01'),
(11,5,'Jana','Editor','2023-09-10'),
(12,5,'Nil','Viewer','2025-02-02');

INSERT INTO SUSCRIPCION VALUES
(1,1,1,'PRO','ACTIVA','2024-01-10',NULL),
(2,1,3,'PRO','CANCELADA','2024-03-01','2024-08-31'),
(3,2,2,'BASIC','ACTIVA','2024-02-20',NULL),
(4,3,4,'PRO','ACTIVA','2025-01-10',NULL),
(5,3,6,'ENTERPRISE','CANCELADA','2024-12-01','2025-03-31'),
(6,4,5,'BASIC','ACTIVA','2024-04-01',NULL),
(7,5,1,'BASIC','CANCELADA','2024-01-05','2024-07-05');

INSERT INTO LOG VALUES
(1,1,1,'LOGIN','2025-07-01 09:00:00'),
(2,1,1,'EXPORT','2025-07-01 09:05:00'),
(3,2,1,'LOGIN','2024-12-12 12:00:00'),
(4,3,2,'LOGIN','2025-01-02 08:10:00'),
(5,3,2,'ERROR','2025-01-03 10:45:00'),
(6,4,2,'LOGIN','2025-02-11 11:00:00'),
(7,5,4,'LOGIN','2025-02-01 10:00:00'),
(8,6,4,'EXPORT','2025-02-01 10:15:00'),
(9,7,6,'LOGIN','2025-03-13 09:30:00'),
(10,8,5,'ERROR','2025-04-05 16:00:00'),
(11,9,5,'LOGIN','2025-04-20 09:00:00'),
(12,10,1,'LOGIN','2025-01-01 07:00:00'),
(13,11,1,'LOGIN','2024-10-01 08:30:00'),
(14,12,3,'ERROR','2025-05-01 12:00:00'),
(15,5,6,'EXPORT','2025-02-10 12:10:00'),
(16,6,6,'LOGIN','2025-02-12 08:00:00'),
(17,7,6,'EXPORT','2025-03-20 12:00:00'),
(18,8,5,'LOGIN','2025-04-06 09:30:00'),
(19,9,5,'EXPORT','2025-04-21 10:00:00'),
(20,10,3,'LOGIN','2025-01-02 08:15:00');
`;

export const FULL_REALM_SCHEMA: TableSchemaMeta[] = [
  // aulaclic
  {
    database: 'aulaclic',
    name: 'oficinas',
    description: 'Regional guild offices and sales quotas',
    rowCount: 9,
    columns: [
      { name: 'oficinas', type: 'INT', nullable: false, key: 'PK' },
      { name: 'ciudad', type: 'VARCHAR(30)', nullable: false },
      { name: 'region', type: 'VARCHAR(20)', nullable: false },
      { name: 'numemp', type: 'INT', nullable: true },
      { name: 'objetivo', type: 'DECIMAL(10,2)', nullable: true },
      { name: 'ventas', type: 'DECIMAL(10,2)', nullable: true },
    ],
    sampleRows: [
      { oficinas: 11, ciudad: 'Valencia', region: 'Este', numemp: 106, objetivo: 575000, ventas: 692637 },
      { oficinas: 12, ciudad: 'Alicante', region: 'Este', numemp: 104, objetivo: 800000, ventas: 735042 },
      { oficinas: 26, ciudad: 'Pamplona', region: 'Norte', numemp: null, objetivo: null, ventas: null },
    ],
  },
  {
    database: 'aulaclic',
    name: 'empleados',
    description: 'Guild archivists & sales reps (note exact column: couta)',
    rowCount: 10,
    columns: [
      { name: 'numemp', type: 'INT', nullable: false, key: 'PK' },
      { name: 'nombre', type: 'VARCHAR(50)', nullable: false },
      { name: 'edad', type: 'INT', nullable: false },
      { name: 'oficina', type: 'INT', nullable: true, key: 'FK', references: 'oficinas(oficinas)' },
      { name: 'titulo', type: 'VARCHAR(30)', nullable: false },
      { name: 'contrato', type: 'DATE', nullable: false },
      { name: 'jefe', type: 'INT', nullable: true },
      { name: 'couta', type: 'DECIMAL(10,2)', nullable: true },
      { name: 'ventas', type: 'DECIMAL(10,2)', nullable: false },
    ],
    sampleRows: [
      { numemp: 101, nombre: 'Antonio Viguer', edad: 45, oficina: 12, titulo: 'Representante', contrato: '1996-10-20', jefe: 104, couta: 300000, ventas: 305000 },
      { numemp: 106, nombre: 'Luis Antonio', edad: 52, oficina: 11, titulo: 'Director general', contrato: '1998-06-14', jefe: null, couta: 275000, ventas: 299000 },
      { numemp: 110, nombre: 'Juan Víctor', edad: 41, oficina: null, titulo: 'Representante', contrato: '2000-01-13', jefe: 104, couta: null, ventas: 76000 },
    ],
  },
  {
    database: 'aulaclic',
    name: 'clientes',
    description: 'Guild clients assigned to sales representatives',
    rowCount: 21,
    columns: [
      { name: 'numclie', type: 'INT', nullable: false, key: 'PK' },
      { name: 'nombre', type: 'VARCHAR(50)', nullable: false },
      { name: 'numemp', type: 'INT', nullable: false, key: 'FK', references: 'empleados(numemp)' },
      { name: 'limitecredito', type: 'DECIMAL(10,2)', nullable: false },
    ],
    sampleRows: [
      { numclie: 2101, nombre: 'Luis García', numemp: 106, limitecredito: 65000 },
      { numclie: 2107, nombre: 'Julia López', numemp: 110, limitecredito: 35000 },
      { numclie: 2123, nombre: 'Grupo Fenix', numemp: 102, limitecredito: 40000 },
    ],
  },
  {
    database: 'aulaclic',
    name: 'productos',
    description: 'Warehouse inventory keyed by (idfab, idproducto)',
    rowCount: 25,
    columns: [
      { name: 'idfab', type: 'VARCHAR(10)', nullable: false, key: 'PK' },
      { name: 'idproducto', type: 'VARCHAR(15)', nullable: false, key: 'PK' },
      { name: 'descripcion', type: 'VARCHAR(60)', nullable: false },
      { name: 'precio', type: 'DECIMAL(10,2)', nullable: false },
      { name: 'existencias', type: 'INT', nullable: false },
    ],
    sampleRows: [
      { idfab: 'aci', idproducto: '41001', descripcion: 'Arandela', precio: 58, existencias: 277 },
      { idfab: 'bic', idproducto: '41003', descripcion: 'Manivela', precio: 652, existencias: 3 },
      { idfab: 'rei', idproducto: '2a44l', descripcion: 'Bomba', precio: 4500, existencias: 12 },
    ],
  },
  {
    database: 'aulaclic',
    name: 'pedidos',
    description: 'Orders linking clients, employees, and products',
    rowCount: 30,
    columns: [
      { name: 'codigo', type: 'INT', nullable: false, key: 'PK' },
      { name: 'numpedido', type: 'INT', nullable: false },
      { name: 'fechapedido', type: 'DATE', nullable: false },
      { name: 'numclie', type: 'INT', nullable: false, key: 'FK', references: 'clientes(numclie)' },
      { name: 'numemp', type: 'INT', nullable: false, key: 'FK', references: 'empleados(numemp)' },
      { name: 'idfab', type: 'VARCHAR(10)', nullable: false, key: 'FK', references: 'productos(idfab)' },
      { name: 'idproducto', type: 'VARCHAR(15)', nullable: false, key: 'FK', references: 'productos(idproducto)' },
      { name: 'cant', type: 'INT', nullable: false },
      { name: 'importe', type: 'DECIMAL(10,2)', nullable: false },
    ],
    sampleRows: [
      { codigo: 1, numpedido: 112961, fechapedido: '2020-12-17', numclie: 2117, numemp: 106, idfab: 'rei', idproducto: '2a44l', cant: 7, importe: 31500 },
      { codigo: 20, numpedido: 113045, fechapedido: '2021-02-02', numclie: 2112, numemp: 108, idfab: 'rei', idproducto: '2a44r', cant: 10, importe: 45000 },
      { codigo: 29, numpedido: 113069, fechapedido: '0000-00-00', numclie: 2109, numemp: 107, idfab: 'imm', idproducto: '775c', cant: 22, importe: 31350 },
    ],
  },

  // EMPRESA1
  {
    database: 'EMPRESA1',
    name: 'EMPRESA',
    description: 'SaaS Citadel tenant organizations',
    rowCount: 5,
    columns: [
      { name: 'id', type: 'INT', nullable: false, key: 'PK' },
      { name: 'nombre', type: 'VARCHAR(80)', nullable: false },
      { name: 'sector', type: 'VARCHAR(50)', nullable: false },
      { name: 'ciudad', type: 'VARCHAR(50)', nullable: true },
    ],
    sampleRows: [
      { id: 1, nombre: 'AlphaTech', sector: 'Tecnología', ciudad: 'Madrid' },
      { id: 2, nombre: 'BetaSoft', sector: 'Servicios', ciudad: null },
      { id: 3, nombre: 'Cloudify', sector: 'Tecnología', ciudad: 'València' },
    ],
  },
  {
    database: 'EMPRESA1',
    name: 'APLICACION',
    description: 'SaaS product catalog and monthly pricing',
    rowCount: 6,
    columns: [
      { name: 'id', type: 'INT', nullable: false, key: 'PK' },
      { name: 'nombre', type: 'VARCHAR(80)', nullable: false },
      { name: 'categoria', type: 'VARCHAR(40)', nullable: false },
      { name: 'version', type: 'VARCHAR(10)', nullable: false },
      { name: 'precio', type: 'DECIMAL(10,2)', nullable: false },
    ],
    sampleRows: [
      { id: 1, nombre: 'TaskFlow', categoria: 'Productividad', version: '3.1', precio: 12 },
      { id: 2, nombre: 'SalesPro', categoria: 'Ventas', version: '2.5', precio: 25 },
      { id: 3, nombre: 'SecureBox', categoria: 'Seguridad', version: '1.9', precio: 30 },
    ],
  },
  {
    database: 'EMPRESA1',
    name: 'USUARIO',
    description: 'Accounts belonging to tenant companies',
    rowCount: 12,
    columns: [
      { name: 'id', type: 'INT', nullable: false, key: 'PK' },
      { name: 'id_empresa', type: 'INT', nullable: false, key: 'FK', references: 'EMPRESA(id)' },
      { name: 'nombre', type: 'VARCHAR(80)', nullable: false },
      { name: 'rol', type: 'VARCHAR(30)', nullable: false },
      { name: 'alta', type: 'DATE', nullable: false },
    ],
    sampleRows: [
      { id: 1, id_empresa: 1, nombre: 'Ana', rol: 'Administrador', alta: '2024-02-10' },
      { id: 5, id_empresa: 3, nombre: 'Noa', rol: 'Administrador', alta: '2025-01-20' },
      { id: 12, id_empresa: 5, nombre: 'Nil', rol: 'Viewer', alta: '2025-02-02' },
    ],
  },
  {
    database: 'EMPRESA1',
    name: 'SUSCRIPCION',
    description: 'Company application plans and active/canceled lifecycle',
    rowCount: 7,
    columns: [
      { name: 'id', type: 'INT', nullable: false, key: 'PK' },
      { name: 'id_empresa', type: 'INT', nullable: false, key: 'FK', references: 'EMPRESA(id)' },
      { name: 'id_app', type: 'INT', nullable: false, key: 'FK', references: 'APLICACION(id)' },
      { name: 'plan', type: 'VARCHAR(30)', nullable: false },
      { name: 'estado', type: 'VARCHAR(20)', nullable: false },
      { name: 'fecha_inicio', type: 'DATE', nullable: false },
      { name: 'fecha_fin', type: 'DATE', nullable: true },
    ],
    sampleRows: [
      { id: 1, id_empresa: 1, id_app: 1, plan: 'PRO', estado: 'ACTIVA', fecha_inicio: '2024-01-10', fecha_fin: null },
      { id: 2, id_empresa: 1, id_app: 3, plan: 'PRO', estado: 'CANCELADA', fecha_inicio: '2024-03-01', fecha_fin: '2024-08-31' },
      { id: 7, id_empresa: 5, id_app: 1, plan: 'BASIC', estado: 'CANCELADA', fecha_inicio: '2024-01-05', fecha_fin: '2024-07-05' },
    ],
  },
  {
    database: 'EMPRESA1',
    name: 'LOG',
    description: 'Telemetry stream of user LOGIN, EXPORT, and ERROR events',
    rowCount: 20,
    columns: [
      { name: 'id', type: 'INT', nullable: false, key: 'PK' },
      { name: 'id_usuario', type: 'INT', nullable: false, key: 'FK', references: 'USUARIO(id)' },
      { name: 'id_app', type: 'INT', nullable: false, key: 'FK', references: 'APLICACION(id)' },
      { name: 'evento', type: 'VARCHAR(80)', nullable: false },
      { name: 'ts', type: 'TIMESTAMP', nullable: false },
    ],
    sampleRows: [
      { id: 1, id_usuario: 1, id_app: 1, evento: 'LOGIN', ts: '2025-07-01 09:00:00' },
      { id: 5, id_usuario: 3, id_app: 2, evento: 'ERROR', ts: '2025-01-03 10:45:00' },
      { id: 14, id_usuario: 12, id_app: 3, evento: 'ERROR', ts: '2025-05-01 12:00:00' },
    ],
  },
];
