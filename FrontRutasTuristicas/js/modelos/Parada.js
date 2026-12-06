class Parada {
    constructor(json) {
        this.id = json.id || 0;
        this.orden = json.orden;
        this.nombre = json.nombre;
        this.ruta = json.ruta;
        this.latitud = json.latitud;
        this.longitud = json.longitud;
        this.tiempo = json.tiempo == null ? null : json.tiempo;
        this.descripcion = json.descripcion || "";
    }
}
