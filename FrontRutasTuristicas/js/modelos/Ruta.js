class Ruta {
    constructor(json) {
        this.id = json.id || 0;
        this.nombre = json.nombre;
        this.descripcion = json.descripcion || "";
        this.ciudad = json.ciudad;
        this.tipo = json.tipo;
    }
}
